import { products } from './catalog';
import { deliveryFee, type CheckoutInput } from './validation';
import { randomUUID, createHash } from 'node:crypto';
export type Order = {
  id: string;
  buyer_id: string;
  payment_method: 'cod' | 'online';
  payment_status: string;
  fulfillment_status: string;
  allocation: string;
  confirmation_status?: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  expires_at: string | null;
  created_at: string;
  order_items: {
    variant_id: string;
    name: string;
    label: string;
    quantity: number;
    price: number;
  }[];
};
export class DemoEngine {
  stock = new Map(products.flatMap((p) => p.variants.map((v) => [v.id, v.stock] as const)));
  orders = new Map<string, Order>();
  requests = new Map<string, { hash: string; order: string }>();
  events = new Map<string, string>();
  checkout(buyer: string, input: CheckoutInput, now = Date.now()) {
    this.expire(now);
    const key = buyer + input.key;
    const hash = createHash('sha256').update(JSON.stringify(input)).digest('hex');
    const prior = this.requests.get(key);
    if (prior) {
      if (prior.hash !== hash) throw Error('Mã yêu cầu đã được dùng với giỏ khác.');
      return this.orders.get(prior.order)!;
    }
    if (new Set(input.items.map((i) => i.variant)).size !== input.items.length)
      throw Error('Sản phẩm bị lặp.');
    const rows = input.items.map((i) => {
      const p = products.find((p) => p.variants.some((v) => v.id === i.variant));
      const v = p?.variants.find((v) => v.id === i.variant);
      if (!v || !p) throw Error('Sản phẩm không còn trong danh mục.');
      return { p, v, quantity: i.quantity };
    });
    const conflicts = rows
      .filter((x) => (this.stock.get(x.v.id) ?? 0) < x.quantity)
      .map((x) => ({
        variant: x.v.id,
        name: x.p.name,
        requested: x.quantity,
        available: this.stock.get(x.v.id) ?? 0,
      }));
    if (conflicts.length) return { error: 'STOCK_CONFLICT', items: conflicts };
    const subtotal = rows.reduce((s, x) => s + x.v.price * x.quantity, 0);
    const fee = deliveryFee(
      input.method,
      input.zone,
      rows.reduce((s, x) => s + x.v.grams * x.quantity, 0),
      rows.some((x) => x.p.perishable),
      input.payment,
    );
    const o: Order = {
      id: randomUUID(),
      buyer_id: buyer,
      payment_method: input.payment,
      payment_status: input.payment === 'cod' ? 'unpaid' : 'pending',
      fulfillment_status: 'new',
      allocation: input.payment === 'cod' ? 'consumed' : 'reserved',
      subtotal,
      delivery_fee: fee,
      total: subtotal + fee,
      expires_at: input.payment === 'online' ? new Date(now + 900000).toISOString() : null,
      created_at: new Date(now).toISOString(),
      order_items: rows.map((x) => ({
        variant_id: x.v.id,
        name: x.p.name,
        label: x.v.label,
        quantity: x.quantity,
        price: x.v.price,
      })),
    };
    rows.forEach((x) => this.stock.set(x.v.id, this.stock.get(x.v.id)! - x.quantity));
    this.orders.set(o.id, o);
    this.requests.set(key, { hash, order: o.id });
    return o;
  }
  release(o: Order) {
    if (!['reserved', 'consumed'].includes(o.allocation)) return;
    for (const i of o.order_items)
      this.stock.set(i.variant_id, this.stock.get(i.variant_id)! + i.quantity);
    o.allocation = o.allocation === 'reserved' ? 'released' : 'restocked';
  }
  expire(now = Date.now()) {
    for (const o of this.orders.values())
      if (o.allocation === 'reserved' && Date.parse(o.expires_at!) <= now) {
        this.release(o);
        o.payment_status = 'expired';
        o.fulfillment_status = 'cancelled';
      }
  }
  owned(id: string, buyer: string) {
    const o = this.orders.get(id);
    if (!o || o.buyer_id !== buyer) throw Error('Không tìm thấy đơn hàng.');
    return o;
  }
  settle(id: string, buyer: string, success: boolean, now = Date.now()) {
    const o = this.owned(id, buyer);
    const event = id + ':' + success;
    if (this.events.has(event)) return o;
    this.events.set(event, event);
    if (['paid', 'refund_required'].includes(o.payment_status)) return o;
    if (
      success &&
      o.allocation === 'reserved' &&
      Date.parse(o.expires_at!) > now &&
      o.fulfillment_status !== 'cancelled'
    ) {
      o.payment_status = 'paid';
      o.allocation = 'consumed';
    } else {
      this.release(o);
      o.payment_status = success ? 'refund_required' : 'failed';
      o.fulfillment_status = 'cancelled';
    }
    return o;
  }
  cancel(id: string, buyer: string) {
    const o = this.owned(id, buyer);
    if (o.fulfillment_status === 'cancelled') return o;
    if (!['new', 'packing'].includes(o.fulfillment_status)) throw Error('Đơn đã được giao vận.');
    this.release(o);
    o.fulfillment_status = 'cancelled';
    o.payment_status =
      o.payment_status === 'paid'
        ? 'refund_required'
        : o.payment_status === 'pending'
          ? 'failed'
          : o.payment_status;
    return o;
  }
}
