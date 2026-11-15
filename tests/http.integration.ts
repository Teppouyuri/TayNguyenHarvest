import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const base = process.env.TEST_APP_URL || 'http://127.0.0.1:3000';
test('local simulator HTTP flow and protected endpoints', async () => {
  const home = await fetch(base);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /Hương vị cao nguyên/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  for (const path of [
    '/san-pham/bo-034',
    '/hanh-trinh/bo-034',
    '/nha-vuon',
    '/cau-chuyen',
    '/quan-tri',
    '/nha-vuon/quan-ly',
    '/tai-khoan',
  ])
    assert.equal((await fetch(base + path)).status, 200, path);
  assert.equal((await fetch(base + '/san-pham/not-a-product')).status, 404);
  const initial = await fetch(base + '/api/orders');
  const cookie = (initial.headers.get('set-cookie') || '').split(';')[0];
  assert.ok(cookie.startsWith('harvest-demo='));
  assert.equal((await initial.json()).demo, true);
  const headers = { 'Content-Type': 'application/json', Origin: base, Cookie: cookie };
  const payload = {
    key: randomUUID(),
    items: [{ variant: 'bo-034-small', quantity: 1 }],
    method: 'pickup',
    zone: 'buon-ma-thuot',
    payment: 'online',
    name: 'Demo HTTP',
    phone: '0901234567',
    address: 'Nhận tại điểm BMT',
  };
  const post = (path: string, body: object, h = headers) =>
    fetch(base + path, { method: 'POST', headers: h, body: JSON.stringify(body) });
  assert.equal(
    (await post('/api/checkout', payload, { ...headers, Origin: 'https://example.invalid' }))
      .status,
    400,
  );
  const quoted = await post('/api/quote', payload);
  assert.equal(quoted.status, 200);
  assert.equal((await quoted.json()).total, 65000);
  const first = await post('/api/checkout', payload);
  assert.equal(first.status, 200);
  const o = await first.json();
  assert.equal(o.payment_status, 'pending');
  assert.equal(o.total, 65000);
  const duplicate = await post('/api/checkout', payload);
  assert.equal((await duplicate.json()).id, o.id);
  const stranger = await post(
    '/api/payment/simulate',
    { id: o.id, success: true },
    { ...headers, Cookie: '' },
  );
  assert.equal(stranger.status, 400);
  const success = await post('/api/payment/simulate', { id: o.id, success: true });
  assert.equal((await success.json()).payment_status, 'paid');
  const orders = await (await fetch(base + '/api/orders', { headers: { Cookie: cookie } })).json();
  assert.equal(orders.orders[0].id, o.id);
  const cancel = await post('/api/orders', { id: o.id });
  assert.equal(cancel.status, 200);
  assert.equal((await post('/api/orders', { id: o.id })).status, 200);
  assert.equal((await fetch(base + '/api/cron/expire', { method: 'POST' })).status, 401);
  assert.equal((await fetch(base + '/api/cron/email', { method: 'POST' })).status, 401);
  assert.equal(
    (await fetch(base + '/api/email/auth-hook', { method: 'POST', body: '{}' })).status,
    503,
  );
  assert.equal(
    (await (await fetch(base + '/api/payment/ipn?vnp_ResponseCode=00')).json()).RspCode,
    '99',
  );
});
