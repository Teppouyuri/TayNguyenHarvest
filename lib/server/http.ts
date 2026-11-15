import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const expected = process.env.APP_URL
    ? new URL(process.env.APP_URL).origin
    : `${new URL(request.url).protocol}//${request.headers.get('host')}`;
  if (!origin || origin !== expected) throw Error('Nguồn yêu cầu không hợp lệ.');
}
const messages: Record<string, string> = {
  AUTH_REQUIRED: 'Vui lòng đăng nhập để đặt hàng.',
  INVALID_CART: 'Giỏ hàng không hợp lệ.',
  INVALID_ITEM: 'Mặt hàng hoặc số lượng không hợp lệ.',
  DUPLICATE_VARIANT: 'Một quy cách sản phẩm bị lặp trong giỏ.',
  DELIVERY_NOT_ELIGIBLE:
    'Giao nhận không phù hợp: kiểm tra khu vực, cân nặng, hàng tươi và điều kiện COD.',
  IDEMPOTENCY_MISMATCH: 'Yêu cầu đã dùng cho giỏ khác. Tải lại trang rồi thử lại.',
  INVALID_CUSTOMER: 'Kiểm tra lại họ tên, số điện thoại và địa chỉ.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  ALREADY_DISPATCHED: 'Đơn đã giao vận, không thể hủy tại đây.',
};
export function failure(error: unknown, status = 400) {
  let message =
    error instanceof ZodError
      ? 'Kiểm tra lại các trường bắt buộc, số điện thoại và số lượng sản phẩm.'
      : error instanceof Error
        ? error.message
        : 'Không thể thực hiện thao tác.';
  message = messages[message] ?? message;
  return NextResponse.json(
    { error: message },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}
