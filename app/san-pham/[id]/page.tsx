import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin, ArrowUpRight } from 'lucide-react';
import QRCode from 'qrcode';
import { getProducts } from '@/lib/server/catalog';
import { ProductDetail } from '@/components/product-detail';
import { InquiryForm } from '@/components/inquiry-form';
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = (await getProducts()).find((p) => p.id === id);
  if (!p) notFound();
  const path = `/hanh-trinh/${p.id}`;
  const base = process.env.APP_URL || 'http://localhost:3000';
  const url = new URL(path, base).href;
  const qr = await QRCode.toDataURL(url, {
    width: 180,
    margin: 2,
    color: { dark: '#204b37', light: '#ffffff' },
  });
  return (
    <div className="page">
      <div className="breadcrumbs">
        <Link href="/">Trang chủ</Link>
        <span>/</span>
        <Link href="/#san-pham">Nông sản</Link>
        <span>/ {p.category}</span>
      </div>
      <div className="detail">
        <div>
          <div className="detail-image">
            <Image
              src={p.image}
              alt={`${p.name} — ảnh minh họa`}
              fill
              sizes="(max-width:760px) 100vw, 50vw"
              priority
            />
          </div>
          <p className="help">Ảnh stock minh họa, không phải ảnh mùa vụ thực tế.</p>
        </div>
        <div className="detail-copy">
          <span className="section-kicker">Hương vị từ vườn</span>
          <h1>{p.name}</h1>
          <p className="origin">
            <MapPin size={14} />
            {p.origin}
          </p>
          <p>{p.description}</p>
          <ProductDetail product={p} />
          <Link href={`/nha-vuon/${p.farmer}`} className="text-link">
            Ghé thăm nhà vườn <ArrowUpRight size={16} />
          </Link>
          <div className="qr-block">
            <Image
              src={qr}
              alt="Mã QR dẫn đến trang hành trình sản phẩm"
              width={115}
              height={115}
              unoptimized
            />
            <div>
              <h3>Biết thêm từ gốc</h3>
              <p>Trồng, thu hoạch, chế biến và bảo quản.</p>
              <Link href={path} className="text-link">
                Mở hành trình & in QR <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
      <InquiryForm product={p.id} />
    </div>
  );
}
