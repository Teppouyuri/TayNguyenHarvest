import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { privileged } from '@/lib/server/supabase';
export async function POST(request: Request) {
  const expected = `Bearer ${process.env.CRON_SECRET ?? ''}`;
  const supplied = request.headers.get('authorization') ?? '';
  if (
    !process.env.CRON_SECRET ||
    Buffer.byteLength(expected) !== Buffer.byteLength(supplied) ||
    !timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))
  )
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data, error } = await privileged().rpc('expire_reservations');
  return NextResponse.json(error ? { error: 'Expiry failed' } : { expired: data }, {
    status: error ? 500 : 200,
  });
}
