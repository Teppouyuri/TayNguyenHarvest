import Link from 'next/link';
import { identity, configured } from '@/lib/server/supabase';
import { manage, reply } from '@/app/actions';
import { ActionForm } from '@/components/action-form';
import { money } from '@/lib/catalog';
export default async function Admin() {
  let account;
  try {
    if (configured()) account = await identity('admin');
  } catch {}
  if (!account)
    return (
      <div className="page">
        <h1>Quản trị vận hành</h1>
        <div className="notice warning">
          Khu vực được bảo vệ. Cần đăng nhập Supabase bằng tài khoản có quyền quản trị. Không có tài
          khoản quản trị mặc định.
        </div>
        <Link href="/tai-khoan" className="button">
          Đăng nhập
        </Link>
      </div>
    );
  const db = account.db;
  const results = await Promise.all([
    db.from('products').select('*,variants(*)'),
    db.from('product_drafts').select('*').eq('status', 'pending'),
    db.from('orders').select('*').order('created_at', { ascending: false }).limit(100),
    db.from('inquiries').select('*').limit(100),
  ]);
  const [products, drafts, orders, inquiries] = results.map((r) => r.data ?? []);
  const error = results.find((r) => r.error)?.error;
  const privatePhotos = Object.fromEntries(
    await Promise.all(
      drafts
        .filter((d) => d.payload.image)
        .map(async (d) => {
          const { data } = await db.storage
            .from('draft-images')
            .createSignedUrl(d.payload.image, 300);
          return [d.id, data?.signedUrl];
        }),
    ),
  );
  return (
    <div className="page">
      <div className="page-header">
        <span className="section-kicker">Vận hành tập trung</span>
        <h1>Quản trị mùa vụ</h1>
        <p>
          Quản lý danh mục, tồn kho và giao nhận. Mọi thanh toán trực tuyến đều ở môi trường
          sandbox.
        </p>
      </div>
      {error && <div className="error">Không thể tải đầy đủ dữ liệu: {error.message}</div>}
      <section className="panel">
        <h2>Bản nháp chờ duyệt</h2>
        {drafts.length ? (
          drafts.map((d) => (
            <div className="management-row" key={d.id}>
              <div>
                <h3>{d.payload.name}</h3>
                <p>{d.payload.description}</p>
                {privatePhotos[d.id] && (
                  <a
                    href={privatePhotos[d.id]}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link"
                  >
                    Xem ảnh riêng tư (hết hạn sau 5 phút)
                  </a>
                )}
                <p>
                  {d.payload.origin} · {money(d.payload.price)} / 1 kg
                </p>
              </div>
              {['approve', 'reject'].map((a) => (
                <ActionForm action={manage} key={a}>
                  <input type="hidden" name="id" value={d.id} />
                  <input type="hidden" name="action" value={a} />
                  <button className={`button ${a === 'reject' ? 'secondary' : ''}`}>
                    {a === 'approve' ? 'Duyệt & tạo sản phẩm' : 'Từ chối'}
                  </button>
                </ActionForm>
              ))}
            </div>
          ))
        ) : (
          <p>Không có bản nháp đang chờ.</p>
        )}
      </section>
      <section className="panel" style={{ marginTop: 25 }}>
        <h2>Sản phẩm & tồn kho</h2>
        <p className="help">
          Nhập số gói có thể bán; không bao gồm lượng đang giữ chỗ. Mỗi điều chỉnh được ghi sổ kho.
        </p>
        {products.map((p) => (
          <div key={p.id} style={{ borderBottom: '1px solid var(--line)', paddingBlock: 15 }}>
            <div className="management-row">
              <h3>{p.name}</h3>
              <ActionForm action={manage}>
                <input type="hidden" name="action" value="product" />
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="published" value={p.published ? 'false' : 'true'} />
                <button className="button secondary">
                  {p.published ? 'Ẩn sản phẩm' : 'Công khai sản phẩm'}
                </button>
              </ActionForm>
            </div>
            <details>
              <summary>Chỉnh sửa tên & mô tả</summary>
              <ActionForm action={manage} className="form-stack">
                <input type="hidden" name="action" value="details" />
                <input type="hidden" name="id" value={p.id} />
                <label>
                  Tên nông sản
                  <input name="name" defaultValue={p.name} minLength={3} maxLength={100} required />
                </label>
                <label>
                  Mô tả
                  <textarea
                    name="description"
                    defaultValue={p.description}
                    minLength={10}
                    maxLength={2000}
                    required
                  />
                </label>
                <button className="button">Lưu thông tin</button>
              </ActionForm>
            </details>
            {p.variants?.map(
              (v: {
                id: string;
                label: string;
                available: number;
                reserved: number;
                price: number;
              }) => (
                <div className="management-row" key={v.id}>
                  <p>
                    {v.label} · Đang giữ: {v.reserved}
                  </p>
                  <ActionForm action={manage}>
                    <input type="hidden" name="action" value="inventory" />
                    <input type="hidden" name="id" value={v.id} />
                    <label>
                      Số gói có thể bán
                      <input
                        aria-label={`Tồn kho ${p.name} ${v.label}`}
                        type="number"
                        name="quantity"
                        defaultValue={v.available}
                        min={0}
                        max={100000}
                        required
                      />
                    </label>
                    <button className="button">Lưu tồn kho</button>
                  </ActionForm>
                  <ActionForm action={manage}>
                    <input type="hidden" name="action" value="price" />
                    <input type="hidden" name="id" value={v.id} />
                    <label>
                      Giá VND
                      <input
                        type="number"
                        name="price"
                        defaultValue={v.price}
                        min={1000}
                        max={10000000}
                        required
                      />
                    </label>
                    <button className="button secondary">Lưu giá</button>
                  </ActionForm>
                </div>
              ),
            )}
          </div>
        ))}
      </section>
      <section style={{ marginTop: 35 }}>
        <h2>Đơn hàng & giao nhận</h2>
        {orders.length ? (
          orders.map((o) => (
            <article className="panel order-card" key={o.id}>
              <div className="order-head">
                <h3>
                  #{o.id.slice(0, 8)} · {money(o.total)}
                </h3>
                <span className="status">
                  Thanh toán: {o.payment_status} · Kho: {o.allocation}
                </span>
              </div>
              <p className="help">
                {o.customer.name} · {o.customer.phone} · {o.customer.address}
              </p>
              <p>Giao nhận: {o.fulfillment_status}</p>
              {o.payment_status === 'refund_required' && (
                <div className="error">
                  Cần đối soát và hoàn tiền qua quy trình sandbox thủ công. Không giao đơn này.
                </div>
              )}
              <ActionForm action={manage}>
                <input type="hidden" name="id" value={o.id} />
                <input type="hidden" name="action" value="fulfillment" />
                <select name="status" aria-label="Trạng thái giao nhận mới">
                  <option value="packing">Đóng gói</option>
                  <option value="shipped">Bàn giao vận chuyển</option>
                  <option value="completed">Hoàn thành / thu COD</option>
                </select>
                <button className="button">Cập nhật giao nhận</button>
              </ActionForm>
              {['new', 'packing'].includes(o.fulfillment_status) && (
                <ActionForm action={manage}>
                  <input type="hidden" name="action" value="cancel" />
                  <input type="hidden" name="id" value={o.id} />
                  <button className="button secondary">Hủy đơn & trả tồn kho</button>
                </ActionForm>
              )}
            </article>
          ))
        ) : (
          <p>Chưa có đơn hàng.</p>
        )}
      </section>
      <section style={{ marginTop: 35 }}>
        <h2>Hỗ trợ câu hỏi riêng</h2>
        {inquiries.map((i) => (
          <div className="panel order-card" key={i.id}>
            <p>{i.message}</p>
            <p className="help">
              {i.product_id} · {i.reply || 'Chưa phản hồi'}
            </p>
            <ActionForm action={reply} className="form-stack">
              <input type="hidden" name="id" value={i.id} />
              <label>
                Phản hồi
                <textarea name="reply" minLength={1} maxLength={2000} required />
              </label>
              <button className="button">Gửi phản hồi</button>
            </ActionForm>
          </div>
        ))}
      </section>
    </div>
  );
}
