import { notFound } from 'next/navigation';
import Link from 'next/link';
import { farmers } from '@/lib/catalog';
import { getProducts } from '@/lib/server/catalog';
export default async function Farmer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const farmer = farmers.find((f) => f.id === id);
  if (!farmer) notFound();
  const products = (await getProducts()).filter((p) => p.farmer === id);
  return (
    <div className="page prose">
      <span className="section-kicker">Nhà vườn hư cấu · {farmer.location}</span>
      <div className="page-header">
        <h1>{farmer.name}</h1>
        <p>
          {farmer.person} · {farmer.crops}
        </p>
      </div>
      <p>{farmer.story}</p>
      <div className="notice">
        Hồ sơ minh họa cho đồ án, không đại diện người sản xuất thực. Không có chứng nhận hữu cơ
        được xác minh.
      </div>
      <h2>Từ khu vườn này</h2>
      {products.map((p) => (
        <div className="management-row" key={p.id}>
          <div>
            <h3>{p.name}</h3>
            <p>{p.note}</p>
          </div>
          <Link className="text-link" href={`/san-pham/${p.id}`}>
            Xem nông sản
          </Link>
        </div>
      ))}
    </div>
  );
}
