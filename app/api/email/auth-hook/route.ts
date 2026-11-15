import { configured } from '@/lib/server/supabase';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyAuthHook } from '@/lib/email/webhook';
import { sendEmail } from '@/lib/email/resend';
import { authConfirmation } from '@/lib/email/template';
export async function POST(request: Request) {
  const secret = process.env.SUPABASE_AUTH_HOOK_SECRET,
    key = process.env.RESEND_API_KEY,
    from = process.env.EMAIL_FROM,
    origin = process.env.APP_URL;
  if (!secret || !key || !from || !origin || !configured())
    return NextResponse.json(
      { error: { http_code: 503, message: 'Email service is not configured.' } },
      { status: 503 },
    );
  const raw = await request.text();
  if (raw.length > 65536 || !verifyAuthHook(raw, request.headers, secret))
    return NextResponse.json(
      { error: { http_code: 401, message: 'Invalid webhook signature.' } },
      { status: 401 },
    );
  try {
    const data = z
      .object({
        user: z.object({ email: z.email() }),
        email_data: z.object({
          token_hash: z.string().min(1).max(500),
          email_action_type: z.enum(['signup', 'recovery']),
        }),
      })
      .parse(JSON.parse(raw));
    const link = new URL('/auth/confirm', origin);
    link.searchParams.set('token_hash', data.email_data.token_hash);
    link.searchParams.set('type', data.email_data.email_action_type);
    await sendEmail(
      {
        from,
        to: [data.user.email],
        ...authConfirmation(data.email_data.email_action_type, link.href),
      },
      key,
      `auth/${request.headers.get('webhook-id')}`,
    );
    return NextResponse.json({});
  } catch {
    return NextResponse.json(
      { error: { http_code: 503, message: 'Unable to send confirmation. Retry later.' } },
      { status: 503 },
    );
  }
}
