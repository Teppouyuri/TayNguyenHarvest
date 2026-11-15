import 'server-only';
import { privileged, configured } from './supabase';
import { sendEmail, EmailDeliveryError } from '@/lib/email/resend';
import { orderConfirmation, type OrderEmailData } from '@/lib/email/template';
export async function deliverOrderEmails() {
  const key = process.env.RESEND_API_KEY,
    from = process.env.EMAIL_FROM,
    origin = process.env.APP_URL;
  if (!configured() || !key || !from || !origin) return { mode: 'not_configured', accepted: 0 };
  const db = privileged();
  const { data: jobs, error } = await db.rpc('claim_order_emails', { batch_size: 10 });
  if (error) throw Error('Cannot claim email queue.');
  let accepted = 0;
  for (const job of jobs ?? []) {
    try {
      const content = orderConfirmation(job.payload as OrderEmailData, origin);
      const pid = await sendEmail(
        { from, to: [job.recipient], ...content },
        key,
        `order-confirmation/${job.order_id}`,
      );
      const { data: finished, error: finishError } = await db.rpc('finish_order_email', {
        eid: job.id,
        lease: job.lease_token,
        pid,
      });
      if (!finishError && finished) accepted++;
    } catch (e) {
      await db.rpc('fail_order_email', {
        eid: job.id,
        lease: job.lease_token,
        retryable: e instanceof EmailDeliveryError && e.retryable,
      });
    }
  }
  return { mode: 'provider_api', accepted };
}
