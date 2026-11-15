import { NextResponse } from 'next/server';
import { checkoutSchema, deliveryFee, deliveryRules } from '@/lib/validation';
import { getProducts } from '@/lib/server/catalog';
import { configured, supabase } from '@/lib/server/supabase';
import { failure, sameOrigin } from '@/lib/server/http';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const input = checkoutSchema
      .omit({ key: true, address: true, name: true, phone: true })
      .parse(await request.json());
    if (new Set(input.items.map((i) => i.variant)).size !== input.items.length)
      throw Error('Sản phẩm bị lặp.');
    const products = await getProducts();
    const rows = input.items.map((i) => {
      const p = products.find((p) => p.variants.some((v) => v.id === i.variant));
      const v = p?.variants.find((v) => v.id === i.variant);
      if (!p || !v) throw Error('Sản phẩm không còn được bán.');
      return { p, v, quantity: i.quantity };
    });
    let rules = deliveryRules;
    if (configured()) {
      const { data, error } = await (await supabase()).from('delivery_rules').select('*');
      if (error || !data) throw Error('Không thể tải cấu hình giao nhận.');
      rules = Object.fromEntries(
        data.map((r) => [
          r.id,
          {
            base: r.base,
            perKg: r.per_kg,
            maxGrams: r.max_grams,
            zones: r.zones,
            perishable: r.perishable,
            cod: r.cod,
          },
        ]),
      ) as typeof deliveryRules;
      if (!rules[input.method]) throw Error('Không tìm thấy phương thức giao nhận.');
    }
    const grams = rows.reduce((n, r) => n + r.v.grams * r.quantity, 0);
    const subtotal = rows.reduce((n, r) => n + r.v.price * r.quantity, 0);
    const fee = deliveryFee(
      input.method,
      input.zone,
      grams,
      rows.some((r) => r.p.perishable),
      input.payment,
      rules,
    );
    return NextResponse.json(
      { subtotal, delivery_fee: fee, total: subtotal + fee, grams },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return failure(e);
  }
}
