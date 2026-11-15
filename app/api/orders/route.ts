import { NextResponse } from 'next/server';
import { configured, identity } from '@/lib/server/supabase';
import { demo, guest } from '@/lib/server/demo';
import { failure, sameOrigin } from '@/lib/server/http';
import { z } from 'zod';
export async function GET() {
  try {
    if (configured()) {
      const { db } = await identity();
      const { data, error } = await db
        .from('orders')
        .select('*,order_items(*)')
        .order('created_at', { ascending: false });
      if (error) throw Error(error.message);
      const { data: emails } = await db.from('email_outbox').select('order_id,status');
      const statuses = new Map((emails ?? []).map((e) => [e.order_id, e.status]));
      return NextResponse.json(
        {
          orders: (data ?? []).map((o) => ({
            ...o,
            confirmation_status: statuses.get(o.id) ?? 'not_queued',
          })),
          demo: false,
        },
        { headers: { 'Cache-Control': 'no-store' } },
      );
    }
    const id = await guest();
    demo().expire();
    return NextResponse.json(
      {
        orders: [...demo().orders.values()].filter((o) => o.buyer_id === id).reverse(),
        demo: true,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return failure(e, 401);
  }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { id } = z.object({ id: z.string().uuid() }).parse(await request.json());
    if (configured()) {
      const { db } = await identity();
      const { error } = await db.rpc('cancel_order', { oid: id });
      if (error) throw Error(error.message);
    } else demo().cancel(id, await guest());
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
