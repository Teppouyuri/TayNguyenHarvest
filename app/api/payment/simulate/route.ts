import { NextResponse } from 'next/server';
import { z } from 'zod';
import { configured } from '@/lib/server/supabase';
import { demo, guest } from '@/lib/server/demo';
import { sameOrigin, failure } from '@/lib/server/http';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    if (configured()) return failure(Error('Trình mô phỏng bị tắt khi kết nối Supabase.'), 403);
    const { id, success } = z
      .object({ id: z.string().uuid(), success: z.boolean() })
      .parse(await request.json());
    const o = demo().owned(id, await guest());
    if (o.payment_method !== 'online') throw Error('Đơn không sử dụng thanh toán trực tuyến.');
    return NextResponse.json(demo().settle(id, await guest(), success));
  } catch (e) {
    return failure(e);
  }
}
