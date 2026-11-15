import { NextResponse } from 'next/server';
import { privileged } from '@/lib/server/supabase';
import { verify } from '@/lib/vnpay';
export async function GET(request: Request) {
  const respond = (RspCode: string, Message: string) =>
    NextResponse.json({ RspCode, Message }, { headers: { 'Cache-Control': 'no-store' } });
  const secret = process.env.VNPAY_HASH_SECRET,
    merchant = process.env.VNPAY_TMN_CODE;
  if (!secret || !merchant) return respond('99', 'Sandbox not configured');
  try {
    const search = new URL(request.url).searchParams;
    const p: Record<string, string> = {};
    for (const [k, v] of search) {
      if (k in p) return respond('97', 'Duplicate parameters');
      p[k] = v;
    }
    if (!verify(p, secret) || p.vnp_TmnCode !== merchant) return respond('97', 'Invalid signature');
    if (
      !/^[0-9]{2}$/.test(p.vnp_ResponseCode ?? '') ||
      !/^[0-9]{2}$/.test(p.vnp_TransactionStatus ?? '') ||
      !/^[0-9]+$/.test(p.vnp_Amount ?? '') ||
      Number(p.vnp_Amount) % 100 !== 0 ||
      !Number.isSafeInteger(Number(p.vnp_Amount)) ||
      !/^[0-9]+$/.test(p.vnp_TransactionNo ?? '')
    )
      return respond('04', 'Invalid fields');
    if (p.vnp_CurrCode && p.vnp_CurrCode !== 'VND') return respond('04', 'Invalid currency');
    const db = privileged();
    const { data: o } = await db
      .from('orders')
      .select('id,total,payment_method')
      .eq('id', p.vnp_TxnRef)
      .single();
    if (!o || o.payment_method !== 'online') return respond('01', 'Order not found');
    if (o.total * 100 !== Number(p.vnp_Amount)) return respond('04', 'Invalid amount');
    const { error } = await db.rpc('settle_payment', {
      oid: o.id,
      transaction: `${p.vnp_TxnRef}:${p.vnp_TransactionNo}`,
      paid_amount: o.total,
      succeeded: p.vnp_ResponseCode === '00' && p.vnp_TransactionStatus === '00',
    });
    if (error) return respond('99', 'Transition rejected');
    return respond('00', 'Confirm Success');
  } catch {
    return respond('99', 'Unable to process');
  }
}
