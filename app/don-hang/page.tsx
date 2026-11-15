import { Orders } from '@/components/orders';
import { configured, identity } from '@/lib/server/supabase';
import Link from 'next/link';
export default async function OrderHistory() {
  let inquiries: { id: string; message: string; reply: string | null }[] = [];
  if (configured()) {
    try {
      const { db, user } = await identity();
      const { data } = await db
        .from('inquiries')
        .select('id,message,reply')
        .eq('buyer_id', user.id);
      inquiries = data ?? [];
    } catch {
      /* Orders component provides the sign-in prompt. */
    }
  }
  return (
    <div className="page">
      <div className="page-header">
        <span className="section-kicker">Theo dõi mùa lành</span>
        <h1>Đơn hàng của tôi</h1>
        <p>Thanh toán và giao nhận được theo dõi riêng biệt.</p>
      </div>
      <Orders />
      {inquiries.length > 0 && (
        <section style={{ marginTop: 40 }}>
          <h2>Câu hỏi riêng của bạn</h2>
          {inquiries.map((i) => (
            <article key={i.id} className="panel order-card">
              <p>{i.message}</p>
              <p className="help">Nhà vườn: {i.reply || 'Chưa có phản hồi'}</p>
            </article>
          ))}
        </section>
      )}
      <Link className="text-link" href="/#san-pham">
        Tiếp tục ghé vườn
      </Link>
    </div>
  );
}
