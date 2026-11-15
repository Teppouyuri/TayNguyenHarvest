import { NextResponse } from 'next/server';
import { supabase } from '@/lib/server/supabase';
export async function GET(request: Request) {
  const url = new URL(request.url),
    hash = url.searchParams.get('token_hash'),
    type = url.searchParams.get('type');
  if (hash && (type === 'signup' || type === 'recovery')) {
    const { error } = await (await supabase()).auth.verifyOtp({ token_hash: hash, type });
    if (!error)
      return NextResponse.redirect(
        new URL(type === 'recovery' ? '/tai-khoan?reset=1' : '/tai-khoan?confirmed=1', url.origin),
      );
  }
  return NextResponse.redirect(new URL('/tai-khoan?error=confirmation', url.origin));
}
