import Link from 'next/link';
import { farmers } from '@/lib/catalog';
export default function Farmers() {
  return (
    <div className="page">
      <div className="page-header">
        <span className="section-kicker">Người giữ mùa xanh</span>
        <h1>Gặp những người làm vườn</h1>
        <p>
          Đằng sau mỗi nông sản là một câu chuyện. Những nhân vật dưới đây là hư cấu để minh họa
          trải nghiệm kết nối nhà vườn.
        </p>
      </div>
      <div className="farmer-grid">
        {farmers.map((f, i) => (
          <article className="panel" key={f.id}>
            <div className="farmer-mark" aria-hidden="true">
              {['❧', '♧', '❦'][i]}
            </div>
            <span className="section-kicker">{f.location}</span>
            <h2>{f.name}</h2>
            <p>{f.story}</p>
            <p>{f.crops}</p>
            <Link href={`/nha-vuon/${f.id}`} className="text-link">
              Ghé thăm {f.person.split(' ').at(-1)}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
