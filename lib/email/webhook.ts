import { createHmac, timingSafeEqual } from 'node:crypto';
export function verifyAuthHook(raw: string, headers: Headers, secret: string, now = Date.now()) {
  const id = headers.get('webhook-id'),
    timestamp = headers.get('webhook-timestamp'),
    signatures = headers.get('webhook-signature');
  if (
    !id ||
    id.length > 200 ||
    !timestamp ||
    !/^\d{1,12}$/.test(timestamp) ||
    !signatures ||
    Math.abs(now / 1000 - Number(timestamp)) > 300
  )
    return false;
  const encoded = secret.replace(/^v1,whsec_|^whsec_/, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false;
  const key = Buffer.from(encoded, 'base64');
  if (key.length < 16) return false;
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${raw}`).digest();
  return signatures.split(' ').some((s) => {
    const [v, b64] = s.split(',');
    if (v !== 'v1' || !b64) return false;
    const actual = Buffer.from(b64, 'base64');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  });
}
