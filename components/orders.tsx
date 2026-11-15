'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { money } from '@/lib/catalog';
import type { Order } from '@/lib/demo-engine';
const payment: Record<string, string> = {
  unpaid: 'Chưa thu tiền (COD)',
  pending: 'Chờ thanh toán',
  paid: 'Đã thanh toán',
  failed: 'Thanh toán thất bại',
  expired: 'Hết hạn thanh toán',
  refund_required: 'Cần đối soát / hoàn tiền',
};
const fulfillment: Record<string, string> = {
  new: 'Mới tiếp nhận',
  packing: 'Đang đóng gói',
  shipped: 'Đang giao',
  completed: 'Đã hoàn thành',
  cancelled: 'Đã hủy',
};
export function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [demo, setDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  async function load() {
    try {
      const r = await fetch('/api/orders', { cache: 'no-store' });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      setOrders(d.orders);
      setDemo(d.demo);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải đơn hàng.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    fetch('/api/orders', { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw Error(d.error);
        if (active) {
          setOrders(d.orders);
          setDemo(d.demo);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function act(path: string, body: object, id: string) {
    setBusy(id);
    setError('');
    try {
      const r = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      if (d.url) {
        window.location.assign(d.url);
        return;
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Thao tác thất bại.');
    } finally {
      setBusy('');
    }
  }
  return (
    <>
      {demo && (
        <div className="notice warning">
          Đơn mô phỏng trong phiên máy chủ hiện tại. Không thu tiền, không giao hàng. Đây không phải
          VNPAY sandbox.
        </div>
      )}
      {error && (
        <div className="error" role="alert">
          {error} <Link href="/tai-khoan">Mở tài khoản</Link>
        </div>
      )}
      {loading ? (
        <p role="status">Đang tải đơn...</p>
      ) : !orders.length ? (
        <div className="empty">
          <h2>Chưa có đơn nào</h2>
          <p>Mùa ngon đang chờ bạn trong khu vườn.</p>
          <Link href="/#san-pham" className="button">
            Chọn nông sản
          </Link>
        </div>
      ) : (
        orders.map((o) => (
          <article key={o.id} className="panel order-card">
            <div className="order-head">
              <div>
                <h2>Đơn #{o.id.slice(0, 8)}</h2>
                <p className="help">{new Date(o.created_at).toLocaleString('vi-VN')}</p>
              </div>
              <strong>{money(o.total)}</strong>
            </div>
            <div className="order-lines">
              {o.order_items?.map((i) => (
                <p key={i.variant_id}>
                  {i.name} · {i.label} × {i.quantity} <strong>{money(i.price * i.quantity)}</strong>
                </p>
              ))}
            </div>
            <div className="total-row">
              <span>Phí giao nhận</span>
              <span>{money(o.delivery_fee)}</span>
            </div>
            <div className="order-actions">
              <span className="status">
                Thanh toán: {payment[o.payment_status] ?? o.payment_status}
              </span>
              <span className="status">
                Giao nhận: {fulfillment[o.fulfillment_status] ?? o.fulfillment_status}
              </span>
            </div>
            {o.payment_status === 'pending' && (
              <p className="help">
                Giữ hàng đến {new Date(o.expires_at!).toLocaleString('vi-VN')}. Chỉ xác nhận thanh
                toán đã được kiểm tra mới chốt hàng.
              </p>
            )}
            {o.payment_status === 'refund_required' && (
              <p className="error">
                Không tự giao đơn này. Thanh toán đến sau khi hàng đã được giải phóng hoặc đơn đã
                hủy; quản trị viên cần đối soát thủ công.
              </p>
            )}
            <div className="order-actions">
              {o.payment_status === 'pending' &&
                (demo ? (
                  <>
                    <button
                      disabled={busy === o.id}
                      className="button"
                      onClick={() =>
                        act('/api/payment/simulate', { id: o.id, success: true }, o.id)
                      }
                    >
                      Mô phỏng thành công
                    </button>
                    <button
                      disabled={busy === o.id}
                      className="button secondary"
                      onClick={() =>
                        act('/api/payment/simulate', { id: o.id, success: false }, o.id)
                      }
                    >
                      Mô phỏng thất bại
                    </button>
                  </>
                ) : (
                  <button
                    disabled={busy === o.id}
                    className="button"
                    onClick={() => act('/api/payment/start', { id: o.id }, o.id)}
                  >
                    Mở VNPAY sandbox
                  </button>
                ))}
              {['new', 'packing'].includes(o.fulfillment_status) && (
                <button
                  disabled={busy === o.id}
                  className="button secondary"
                  onClick={() => act('/api/orders', { id: o.id }, o.id)}
                >
                  Hủy đơn & trả tồn kho
                </button>
              )}
            </div>
          </article>
        ))
      )}
    </>
  );
}
