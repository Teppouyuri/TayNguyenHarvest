import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="not-found">
      <h1>Lối này chưa vào vườn.</h1>
      <p>Trang bạn tìm không tồn tại hoặc sản phẩm chưa được công khai.</p>
      <Link href="/" className="button">
        Về trang chủ
      </Link>
    </div>
  );
}
