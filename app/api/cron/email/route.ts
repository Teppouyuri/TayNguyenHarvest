import { NextResponse } from 'next/server';
import { authorizedCron } from '@/lib/server/cron';
import { deliverOrderEmails } from '@/lib/server/email';
export async function POST(request: Request) {
  if (!authorizedCron(request))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return NextResponse.json(await deliverOrderEmails());
  } catch {
    return NextResponse.json({ error: 'Email dispatch unavailable' }, { status: 503 });
  }
}
