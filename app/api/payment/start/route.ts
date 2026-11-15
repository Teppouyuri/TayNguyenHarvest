import { NextResponse } from 'next/server';
import { identity } from '@/lib/server/supabase';
import { failure, sameOrigin } from '@/lib/server/http';
import { canonical, signature, SANDBOX, vnDate } from '@/lib/vnpay';
import { z } from 'zod';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const secret = process.env.VNPAY_HASH_SECRET,
      merchant = process.env.VNPAY_TMN_CODE,
      app = process.env.APP_URL;
    if (!secret || !merchant || !app)
      throw Error('Chưa cấu hình VNPAY sandbox. Đơn vẫn chờ thanh toán và sẽ tự hết hạn.');
    const { id } = z.object({ id: z.string().uuid() }).parse(await request.json());
    const { db, user } = await identity();
    const { data: o } = await db
      .from('orders')
      .select('*')
      .eq('id', id)
      .eq('buyer_id', user.id)
      .single();
    if (
      !o ||
      o.payment_status !== 'pending' ||
      o.allocation !== 'reserved' ||
      Date.parse(o.expires_at) <= Date.now()
    )
      throw Error('Đơn không còn trong thời hạn thanh toán.');
    const params: Record<string, string> = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: merchant,
      vnp_Amount: String(o.total * 100),
      vnp_CurrCode: 'VND',
      vnp_TxnRef: o.id,
      vnp_OrderInfo: `Thanh toan don ${o.id}`,
      vnp_OrderType: 'other',
      vnp_Locale: 'vn',
      vnp_ReturnUrl: `${new URL(app).origin}/don-hang`,
      vnp_IpAddr: '127.0.0.1',
      vnp_CreateDate: vnDate(new Date()),
      vnp_ExpireDate: vnDate(new Date(o.expires_at)),
    };
    return NextResponse.json({
      url: `${SANDBOX}?${canonical(params)}&vnp_SecureHash=${signature(params, secret)}`,
    });
  } catch (e) {
    return failure(e);
  }
}
