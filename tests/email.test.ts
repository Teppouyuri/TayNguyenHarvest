import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { orderConfirmation, authConfirmation } from '../lib/email/template';
import { sendEmail, EmailDeliveryError } from '../lib/email/resend';
import { verifyAuthHook } from '../lib/email/webhook';
test('order email escapes user content and clearly identifies the class demo', () => {
  const email = orderConfirmation(
    {
      orderId: '10000000-0000-4000-8000-000000000001',
      name: '<script>x</script>',
      total: 65000,
      fee: 0,
      items: [{ name: 'Bơ & rau', label: '1 kg', price: 65000, quantity: 1 }],
    },
    'https://harvest.example',
  );
  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.html.includes('&lt;script&gt;'));
  assert.ok(email.html.includes('Bơ &amp; rau'));
  assert.match(email.text, /không phải xác nhận đã thu tiền/);
  assert.ok(email.html.includes('https://harvest.example/don-hang'));
  assert.ok(!email.html.includes('vnp_'));
});
test('Auth confirmation/recovery templates contain the intended verification link', () => {
  for (const type of ['signup', 'recovery'] as const) {
    const email = authConfirmation(
      type,
      'https://harvest.example/auth/confirm?token_hash=abc&type=' + type,
    );
    assert.ok(email.html.includes('&amp;type='));
    assert.ok(email.text.includes('/auth/confirm?'));
  }
});
test('Resend uses API auth and stable idempotency, not SMTP sender credentials', async () => {
  let captured: RequestInit | undefined;
  const fake: typeof fetch = async (url, init) => {
    assert.equal(url, 'https://api.resend.com/emails');
    captured = init;
    return Response.json({ id: 'provider-fixture' });
  };
  const result = await sendEmail(
    {
      from: 'Harvest <demo@example.com>',
      to: ['test@example.com'],
      subject: 'test',
      text: 'test',
      html: '<p>test</p>',
    },
    'test-api-key',
    'order-confirmation/fixture',
    fake,
  );
  assert.equal(result, 'provider-fixture');
  assert.equal(
    (captured!.headers as Record<string, string>)['Idempotency-Key'],
    'order-confirmation/fixture',
  );
  assert.equal((captured!.headers as Record<string, string>).Authorization, 'Bearer test-api-key');
  assert.ok(!String(captured!.body).includes('test-api-key'));
  assert.ok(!String(captured!.body).includes('password'));
});
test('provider network/rate failures retry, configuration failures require review', async () => {
  const payload = {
    from: 'a@example.com',
    to: ['b@example.com'],
    subject: 's',
    text: 't',
    html: 'h',
  };
  for (const status of [429, 503, 400]) {
    await assert.rejects(
      sendEmail(payload, 'fixture', 'fixture', async () => new Response('', { status })),
      (e: unknown) => e instanceof EmailDeliveryError && e.retryable === (status !== 400),
    );
  }
  await assert.rejects(
    sendEmail(payload, 'fixture', 'fixture', async () => {
      throw Error('network');
    }),
    (e: unknown) => e instanceof EmailDeliveryError && e.uncertain,
  );
});
test('Auth webhook verifies raw payload signature and rejects stale, changed or unsigned requests', () => {
  const raw = '{"event":"signup"}';
  const secret = Buffer.alloc(32, 7).toString('base64');
  const timestamp = '1700000000';
  const signature = createHmac('sha256', Buffer.from(secret, 'base64'))
    .update(`event-1.${timestamp}.${raw}`)
    .digest('base64');
  const headers = new Headers({
    'webhook-id': 'event-1',
    'webhook-timestamp': timestamp,
    'webhook-signature': `v1,${signature}`,
  });
  assert.ok(verifyAuthHook(raw, headers, 'v1,whsec_' + secret, 1700000000000));
  assert.ok(!verifyAuthHook(raw + ' ', headers, secret, 1700000000000));
  assert.ok(!verifyAuthHook(raw, headers, secret, 1700000600000));
  assert.ok(!verifyAuthHook(raw, new Headers(), secret, 1700000000000));
});
