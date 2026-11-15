import Link from 'next/link';
import { identity, configured } from '@/lib/server/supabase';
import { ActionForm } from '@/components/action-form';
import { draft, reply } from '@/app/actions';
import { categories } from '@/lib/catalog';
export default async function FarmerManagement() {
  let account;
  try {
    if (configured()) account = await identity('farmer');
  } catch {}
  if (!account)
    return (
      <div className="page">
        <h1>Góc nhà vườn</h1>
        <div className="notice warning">
          Cần tài khoản Supabase có quyền nhà vườn được cấp bởi quản lý hệ thống.
        </div>
        <Link className="button" href="/tai-khoan">
          Mở tài khoản
        </Link>
      </div>
    );
  const { db, user } = account;
  const [{ data: drafts }, { data: inquiries }] = await Promise.all([
    db
      .from('product_drafts')
      .select('*')
      .eq('author', user.id)
      .order('created_at', { ascending: false }),
    db.from('inquiries').select('*'),
  ]);
  return (
    <div className="page">
      <div className="page-header">
        <h1>Góc nhà vườn</h1>
        <p>
          Sản phẩm cần được quản trị viên duyệt. Checkout do hệ thống trung tâm vận hành; không có
          chi trả nhà vườn.
        </p>
      </div>
      <div className="two-col">
        <section className="panel">
          <h2>Giới thiệu nông sản mới</h2>
          <ActionForm action={draft} className="form-stack">
            <label>
              Tên nông sản
              <input name="name" minLength={3} maxLength={100} required />
            </label>
            <label>
              Danh mục
              <select name="category">
                {categories.slice(1).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Vùng trồng
              <input name="origin" minLength={3} maxLength={100} required />
            </label>
            <label>
              Mô tả
              <textarea name="description" minLength={10} maxLength={2000} required />
            </label>
            <label>
              Giá cho gói 1 kg (VND)
              <input type="number" name="price" min={1000} max={10000000} step={1000} required />
            </label>
            <label>
              Ảnh sản phẩm (không bắt buộc)
              <input type="file" name="image" accept="image/jpeg,image/png,image/webp" />
              <span className="help">
                Tối đa 5 MB. Ảnh được lưu riêng tư; chỉ công khai khi quản trị viên duyệt. Chỉ tải
                ảnh bạn có quyền sử dụng.
              </span>
            </label>
            <p className="help">
              Nếu không tải ảnh, bản nháp dùng ảnh minh họa. Khi được duyệt, tồn kho khởi tạo bằng
              0; quản trị viên nhập tồn trước khi bán.
            </p>
            <button className="button">Gửi duyệt sản phẩm</button>
          </ActionForm>
        </section>
        <section className="panel">
          <h2>Bản nháp của tôi</h2>
          {drafts?.length ? (
            drafts.map((d) => (
              <div className="management-row" key={d.id}>
                <h3>{d.payload.name}</h3>
                <span className="status">
                  {d.status === 'pending'
                    ? 'Chờ duyệt'
                    : d.status === 'approved'
                      ? 'Đã duyệt'
                      : 'Từ chối'}
                </span>
              </div>
            ))
          ) : (
            <p>Chưa có bản nháp.</p>
          )}
        </section>
      </div>
      <section style={{ marginTop: 35 }}>
        <h2>Câu hỏi riêng</h2>
        {inquiries?.length ? (
          inquiries.map((i) => (
            <div className="panel order-card" key={i.id}>
              <p>{i.message}</p>
              <p className="help">Sản phẩm: {i.product_id}</p>
              {i.reply && <p>Đã phản hồi: {i.reply}</p>}
              <ActionForm action={reply} className="form-stack">
                <input type="hidden" name="id" value={i.id} />
                <label>
                  Phản hồi
                  <textarea name="reply" maxLength={2000} minLength={1} required />
                </label>
                <button className="button">Gửi phản hồi riêng</button>
              </ActionForm>
            </div>
          ))
        ) : (
          <p>Chưa có câu hỏi.</p>
        )}
      </section>
    </div>
  );
}
