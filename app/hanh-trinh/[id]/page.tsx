import Link from 'next/link';
import Image from 'next/image';
import QRCode from 'qrcode';
import { notFound } from 'next/navigation';
import { education, farmers } from '@/lib/catalog';
import { getProducts } from '@/lib/server/catalog';
import { PrintButton } from '@/components/product-detail';
export default async function Journey({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = (await getProducts()).find((p) => p.id === id);
  if (!p) notFound();
  const e = education[p.category];
  const f = farmers.find((f) => f.id === p.farmer);
  const url = new URL(`/hanh-trinh/${p.id}`, process.env.APP_URL || 'http://localhost:3000').href;
  const qr = await QRCode.toDataURL(url, { width: 300, margin: 3 });
  return (
    <div className="page">
      <div className="breadcrumbs">
        <Link href={`/san-pham/${id}`}>{p.name}</Link>
        <span>/ Hành trình từ gốc</span>
      </div>
      <div className="page-header">
        <span className="section-kicker">Hiểu nông sản, gần nhà vườn</span>
        <h1>Hành trình {p.name.toLowerCase()}</h1>
        <p>Nội dung giáo dục minh họa. Đây không phải hồ sơ kiểm định hay chứng nhận lô hàng.</p>
      </div>
      <div className="education-grid">
        {[
          ['Trồng & chăm sóc', e.cultivation],
          ['Thu hoạch đúng lúc', e.harvest],
          ['Sơ chế & chế biến', e.processing],
          ['Giữ ngon tại nhà', e.storage],
        ].map(([h, t]) => (
          <section className="panel" key={h}>
            <h2>{h}</h2>
            <p>{t}</p>
          </section>
        ))}
      </div>
      <div className="qr-block">
        <Image
          src={qr}
          width={150}
          height={150}
          alt="Mã QR của trang giáo dục công khai này"
          unoptimized
        />
        <div>
          <h3>{f?.name ?? 'Nhà vườn đối tác'}</h3>
          <p>{p.origin} · Nhà vườn hư cấu trong đồ án.</p>
          <Link href={`/nha-vuon/${p.farmer}`} className="text-link">
            Đọc câu chuyện nhà vườn
          </Link>
          <p>
            <a href={url}>{url}</a>
          </p>
        </div>
      </div>
      <PrintButton />
      <p className="help">
        Khi quét bằng điện thoại khác, APP_URL cần là địa chỉ máy chủ mà điện thoại truy cập được.
        QR chỉ chứa đường dẫn công khai.
      </p>
    </div>
  );
}
