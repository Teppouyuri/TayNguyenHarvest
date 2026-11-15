import 'server-only';
import { timingSafeEqual } from 'node:crypto';
export function authorizedCron(request: Request) {
  const expected = `Bearer ${process.env.CRON_SECRET ?? ''}`,
    supplied = request.headers.get('authorization') ?? '';
  return (
    Boolean(process.env.CRON_SECRET) &&
    Buffer.byteLength(expected) === Buffer.byteLength(supplied) &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))
  );
}
