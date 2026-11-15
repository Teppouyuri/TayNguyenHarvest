import { after } from 'next/server';
import { deliverOrderEmails } from '@/lib/server/email';
import { NextResponse } from 'next/server';
import { checkoutSchema } from '@/lib/validation';
import { configured, identity } from '@/lib/server/supabase';
import { demo, guest } from '@/lib/server/demo';
import { sameOrigin, failure } from '@/lib/server/http';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const input = checkoutSchema.parse(await request.json());
    let data;
    if (configured()) {
      const { db } = await identity();
      const result = await db.rpc('checkout', { payload: input });
      if (result.error) throw Error(result.error.message);
      data = result.data;
      if (data.id)
        after(async () => {
          try {
            await deliverOrderEmails();
          } catch {
            /* Durable queue is retried by the protected scheduler. */
          }
        });
    } else {
      data = demo().checkout(await guest(), input);
    }
    return NextResponse.json(data, {
      status: data.error ? 409 : 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    return failure(e);
  }
}
