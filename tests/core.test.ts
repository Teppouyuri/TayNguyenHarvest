import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DemoEngine } from '../lib/demo-engine';
import { deliveryFee, checkoutSchema, type CheckoutInput } from '../lib/validation';
import { signature, verify, canonical, SANDBOX } from '../lib/vnpay';
const input = (override: Partial<CheckoutInput> = {}): CheckoutInput => ({
  key: randomUUID(),
  items: [{ variant: 'bo-034-small', quantity: 1 }],
  method: 'pickup',
  zone: 'buon-ma-thuot',
  payment: 'cod',
  name: 'Khách demo',
  phone: '0901234567',
  address: 'Nhận tại điểm BMT',
  ...override,
});
test('server delivery rules enforce zones, weight, perishability and COD', () => {
  assert.equal(deliveryFee('standard', 'nationwide', 1500, false, 'cod'), 28000);
  assert.equal(deliveryFee('pickup', 'dak-lak', 50000, true, 'cod'), 0);
  assert.throws(() => deliveryFee('standard', 'nationwide', 1000, true, 'cod'));
  assert.throws(() => deliveryFee('express', 'dak-lak', 1000, false, 'online'));
  assert.throws(() => deliveryFee('express', 'buon-ma-thuot', 11000, false, 'online'));
  assert.throws(() => deliveryFee('express', 'buon-ma-thuot', 1000, false, 'cod'));
});
test('malformed checkout is rejected', () => {
  assert.equal(checkoutSchema.safeParse(input()).success, true);
  assert.equal(checkoutSchema.safeParse(input({ items: [] })).success, false);
  assert.equal(
    checkoutSchema.safeParse(input({ items: [{ variant: 'x', quantity: -1 }] })).success,
    false,
  );
});
test('simulator last item priority and whole-cart failure (not a database test)', async () => {
  const e = new DemoEngine();
  e.stock.set('bo-034-small', 1);
  const results = await Promise.all(
    Array.from({ length: 8 }, (_, i) =>
      Promise.resolve().then(() => e.checkout(String(i), input())),
    ),
  );
  assert.equal(results.filter((r) => 'id' in r).length, 1);
  assert.equal(e.stock.get('bo-034-small'), 0);
  const old = e.stock.get('tieu-den-small');
  const failed = e.checkout(
    'loser',
    input({
      items: [
        { variant: 'tieu-den-small', quantity: 1 },
        { variant: 'bo-034-small', quantity: 1 },
      ],
    }),
  );
  assert.ok('error' in failed);
  assert.equal(e.stock.get('tieu-den-small'), old);
});
test('simulator retries, ownership, expiry, late success and restocking', () => {
  const e = new DemoEngine();
  const i = input({ payment: 'online' });
  const o = e.checkout('a', i, 1000);
  assert.ok('id' in o);
  assert.equal(e.checkout('a', i, 1001), o);
  assert.throws(() => e.checkout('a', { ...i, address: 'Different address' }));
  assert.throws(() => e.owned(o.id, 'b'));
  e.expire(1000000);
  assert.equal(e.stock.get('bo-034-small'), 24);
  e.settle(o.id, 'a', true, 1000001);
  assert.equal(o.payment_status, 'refund_required');
  e.settle(o.id, 'a', true, 1000002);
  e.cancel(o.id, 'a');
  assert.equal(e.stock.get('bo-034-small'), 24);
});
test('simulator duplicate success/cancellation does not duplicate movements', () => {
  const e = new DemoEngine();
  const o = e.checkout('a', input({ payment: 'online' }));
  assert.ok('id' in o);
  e.settle(o.id, 'a', true);
  e.settle(o.id, 'a', true);
  assert.equal(e.stock.get('bo-034-small'), 23);
  e.cancel(o.id, 'a');
  e.cancel(o.id, 'a');
  assert.equal(e.stock.get('bo-034-small'), 24);
});
test('sandbox signatures sort and encode fields, reject tampering and malformed hashes', () => {
  const p = { vnp_TxnRef: 'order', vnp_Amount: '10000', vnp_OrderInfo: 'mua ca phe' };
  const secret = 'test-only-signing-fixture';
  const signed = { ...p, vnp_SecureHash: signature(p, secret) };
  assert.equal(canonical(p), 'vnp_Amount=10000&vnp_OrderInfo=mua+ca+phe&vnp_TxnRef=order');
  assert.ok(verify(signed, secret));
  assert.ok(!verify({ ...signed, vnp_Amount: '20000' }, secret));
  assert.ok(!verify({ ...signed, vnp_SecureHash: 'zz' }, secret));
  assert.ok(SANDBOX.startsWith('https://sandbox.vnpayment.vn/'));
});
