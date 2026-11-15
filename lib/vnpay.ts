// Pure cryptographic helpers. Only server callers supply secrets.
import { createHmac, timingSafeEqual } from 'node:crypto';
export const SANDBOX = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
export function canonical(params: Record<string, string>) {
  return Object.keys(params)
    .filter((k) => k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType')
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
    .join('&');
}
export function signature(params: Record<string, string>, secret: string) {
  return createHmac('sha512', secret).update(canonical(params)).digest('hex');
}
export function verify(params: Record<string, string>, secret: string) {
  const supplied = params.vnp_SecureHash ?? '';
  if (!/^[a-f0-9]{128}$/i.test(supplied)) return false;
  return timingSafeEqual(
    Buffer.from(supplied, 'hex'),
    Buffer.from(signature(params, secret), 'hex'),
  );
}
export function vnDate(date: Date) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
    .format(date)
    .replace(/[^0-9]/g, '');
}
