export type OrderEmailData = {
  orderId: string;
  name: string;
  total: number;
  fee: number;
  items: { name: string; label: string; quantity: number; price: number }[];
};
export const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
const vnd = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);
export function orderConfirmation(data: OrderEmailData, origin: string) {
  const id = data.orderId.slice(0, 8);
  const url = new URL('/don-hang', origin).href;
  const lines = data.items.map(
    (i) => `${i.name} (${i.label}) × ${i.quantity}: ${vnd(i.price * i.quantity)}`,
  );
  const subject = `Tây Nguyên Harvest · Đã tiếp nhận đơn thử nghiệm #${id}`;
  const text = `Chào ${data.name},\n\nĐã tiếp nhận đơn thử nghiệm #${id}.\n${lines.join('\n')}\nPhí giao nhận: ${vnd(data.fee)}\nTổng: ${vnd(data.total)}\n\nTheo dõi đơn: ${url}\n\nĐây là đồ án minh họa. Email xác nhận tiếp nhận đơn, không phải xác nhận đã thu tiền hoặc giao hàng. Không có giao dịch hay giao hàng thật.`;
  const html = `<div lang="vi" style="background:#faf8f1;color:#204b37;font-family:Arial,sans-serif;padding:32px;max-width:640px;margin:auto"><h1 style="font-size:25px">Tây Nguyên Harvest</h1><h2>Đã tiếp nhận đơn thử nghiệm #${escapeHtml(id)}</h2><p>Chào ${escapeHtml(data.name)},</p><p>Cảm ơn bạn đã ghé vườn. Các sản phẩm trong đơn:</p><ul>${lines.map((l) => `<li style="margin-bottom:12px">${escapeHtml(l)}</li>`).join('')}</ul><p>Phí giao nhận: ${escapeHtml(vnd(data.fee))}</p><p><strong>Tổng: ${escapeHtml(vnd(data.total))}</strong></p><p><a href="${escapeHtml(url)}" style="color:#204b37">Theo dõi đơn hàng</a></p><p style="font-size:13px">Đồ án minh họa · Không giao dịch hoặc giao hàng thật. Đây là xác nhận tiếp nhận đơn, không phải xác nhận đã thanh toán.</p></div>`;
  return { subject, text, html };
}
export function authConfirmation(type: 'signup' | 'recovery', url: string) {
  const heading = type === 'signup' ? 'Xác nhận địa chỉ email' : 'Đặt lại mật khẩu';
  return {
    subject: `${heading} · Tây Nguyên Harvest`,
    text: `${heading}\n\nMở liên kết: ${url}\n\nNếu bạn không yêu cầu, hãy bỏ qua email này. Không chia sẻ liên kết hoặc mã xác nhận.`,
    html: `<div lang="vi" style="font-family:Arial,sans-serif;padding:32px;background:#faf8f1;color:#204b37;max-width:600px;margin:auto"><h1>Tây Nguyên Harvest</h1><h2>${heading}</h2><p><a href="${escapeHtml(url)}">${heading}</a></p><p>Nếu bạn không yêu cầu, hãy bỏ qua email này. Không chia sẻ liên kết hoặc mã xác nhận.</p></div>`,
  };
}
