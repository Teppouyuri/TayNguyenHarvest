'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Minus, Trash2, ShoppingBag, ArrowUpRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type Product, money } from '@/lib/catalog';
import { useCart, setCart } from './cart-store';
export function Checkout({ products, demo }: { products: Product[]; demo: boolean }) {
  const cart = useCart();
  const router = useRouter();
  const key = useRef<string | null>(null);
  const fingerprint = useRef('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [quote, setQuote] = useState<{
    subtotal: number;
    delivery_fee: number;
    total: number;
    fingerprint: string;
  } | null>(null);
  const rows = cart.map((i) => {
    const p = products.find((p) => p.variants.some((v) => v.id === i.variant));
    return { i, p, v: p?.variants.find((v) => v.id === i.variant) };
  });
  const subtotal = rows.reduce((s, { i, v }) => s + (v?.price ?? 0) * i.quantity, 0);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);
    const quoting = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'quote';
    const form = new FormData(event.currentTarget);
    const input = {
      items: cart,
      method: form.get('method'),
      zone: form.get('zone'),
      payment: form.get('payment'),
      name: form.get('name'),
      phone: form.get('phone'),
      address: form.get('address'),
    };
    const next = JSON.stringify(input);
    if (fingerprint.current !== next) {
      key.current = crypto.randomUUID();
      fingerprint.current = next;
    }
    try {
      const res = await fetch(quoting ? '/api/quote' : '/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, key: key.current }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.items)
          setError(
            data.items
              .map(
                (i: { name: string; requested: number; available: number }) =>
                  `${i.name}: yêu cầu ${i.requested} gói, hiện còn ${i.available} gói.`,
              )
              .join('\n'),
          );
        else setError(data.error || 'Không thể đặt hàng.');
        return;
      }
      if (quoting) {
        setQuote({ ...data, fingerprint: JSON.stringify(cart) });
        return;
      }
      setCart([]);
      router.push('/don-hang');
    } catch {
      setError('Kết nối bị gián đoạn. Giỏ của bạn được giữ lại; thử lại để kiểm tra cùng yêu cầu.');
    } finally {
      setPending(false);
    }
  }
  if (!cart.length)
    return (
      <div className="empty">
        <ShoppingBag size={48} />
        <h2>Giỏ đang đợi một mùa ngon</h2>
        <p>Ghé vườn chọn nông sản cho căn bếp của bạn.</p>
        <Link className="button" href="/#san-pham">
          Khám phá nông sản <ArrowUpRight size={17} />
        </Link>
      </div>
    );
  return (
    <>
      <div className={`notice ${demo ? 'warning' : ''}`}>
        {demo
          ? 'Chế độ mô phỏng cục bộ · Không có đơn thật, không thu tiền. Đơn và tồn kho mô phỏng có thể mất khi máy chủ khởi động lại.'
          : 'Đơn hàng sử dụng Supabase. Thanh toán trực tuyến chỉ dùng VNPAY sandbox.'}
      </div>
      <div className="cart-layout">
        <div>
          {rows.map(({ i, p, v }) => (
            <article className="cart-row" key={i.variant}>
              {p && <Image src={p.image} alt={p.name} width={70} height={78} />}
              <div>
                <h3>{p?.name ?? 'Sản phẩm không còn được bán'}</h3>
                <p>{v?.label ?? i.variant}</p>
                <div className="quantity">
                  <button
                    aria-label={`Giảm ${p?.name}`}
                    onClick={() =>
                      setCart(
                        cart.map((x) =>
                          x.variant === i.variant
                            ? { ...x, quantity: Math.max(1, x.quantity - 1) }
                            : x,
                        ),
                      )
                    }
                  >
                    <Minus size={14} />
                  </button>
                  <span>{i.quantity}</span>
                  <button
                    aria-label={`Tăng ${p?.name}`}
                    onClick={() =>
                      setCart(
                        cart.map((x) =>
                          x.variant === i.variant
                            ? { ...x, quantity: Math.min(50, x.quantity + 1) }
                            : x,
                        ),
                      )
                    }
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button
                  className="remove"
                  onClick={() => setCart(cart.filter((x) => x.variant !== i.variant))}
                >
                  <Trash2 size={13} />
                  Xóa
                </button>
              </div>
              <strong>{money((v?.price ?? 0) * i.quantity)}</strong>
            </article>
          ))}
          <p className="help" style={{ marginTop: 20 }}>
            Thêm vào giỏ không giữ hàng. Đơn được hệ thống chấp nhận trước sẽ được ưu tiên tồn kho.
          </p>
          <Link className="text-link" href="/#san-pham">
            Chọn thêm từ vườn
          </Link>
        </div>
        <form className="panel form-stack" onSubmit={submit} onChange={() => setQuote(null)}>
          <h2>Gửi mùa lành đến bạn</h2>
          <div className="field-row">
            <label>
              Họ và tên
              <input name="name" autoComplete="name" minLength={2} maxLength={100} required />
            </label>
            <label>
              Số điện thoại
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                pattern="(0|\+84)[0-9]{9,10}"
                required
                placeholder="09xxxxxxxx"
              />
            </label>
          </div>
          <label>
            Địa chỉ / thông tin nhận tại điểm
            <textarea
              name="address"
              minLength={8}
              maxLength={500}
              autoComplete="street-address"
              required
              placeholder="Địa chỉ nhận, hoặc ghi nhận tại điểm Buôn Ma Thuột"
            />
          </label>
          <label>
            Khu vực
            <select name="zone">
              <option value="buon-ma-thuot">Nội thành Buôn Ma Thuột</option>
              <option value="dak-lak">Khu vực Đắk Lắk</option>
              <option value="nationwide">Tỉnh thành khác</option>
            </select>
          </label>
          <label>
            Giao nhận
            <select name="method">
              <option value="pickup">Nhận tại điểm · Miễn phí</option>
              <option value="standard">Tiêu chuẩn · từ 25.000 ₫ · Hàng khô</option>
              <option value="express">Giao nhanh · từ 20.000 ₫ · Nội thành BMT</option>
            </select>
          </label>
          <p className="help">
            Tiêu chuẩn: tối đa 20 kg, chỉ hàng khô. Giao nhanh: tối đa 10 kg, không COD. Nhận tại
            điểm: tối đa 50 kg. Phí tăng theo kg, được tính lại trên máy chủ khi xác nhận.
          </p>
          <label>
            Thanh toán
            <select name="payment">
              <option value="cod">COD / trả khi nhận hàng</option>
              <option value="online">
                {demo
                  ? 'Trình mô phỏng thanh toán (không phải VNPAY)'
                  : 'VNPAY sandbox (không thu tiền thật)'}
              </option>
            </select>
          </label>
          <div>
            <div className="total-row">
              <span>Tạm tính</span>
              <strong>{money(subtotal)}</strong>
            </div>
            <div className="total-row">
              <span>Phí giao nhận</span>
              <span>
                {quote && quote.fingerprint === JSON.stringify(cart)
                  ? money(quote.delivery_fee)
                  : 'Chưa tính phí'}
              </span>
            </div>
            {quote && quote.fingerprint === JSON.stringify(cart) && (
              <div className="total-row grand">
                <span>Tổng dự kiến</span>
                <strong>{money(quote.total)}</strong>
              </div>
            )}
          </div>
          <button
            type="submit"
            value="quote"
            formNoValidate
            className="button secondary"
            disabled={pending}
          >
            Tính phí & xem tổng
          </button>
          {error && (
            <div role="alert" className="error">
              {error}
            </div>
          )}
          <button disabled={pending || rows.some((r) => !r.v)} className="button">
            {pending
              ? 'Đang kiểm tra tồn kho...'
              : demo
                ? 'Xác nhận đơn mô phỏng'
                : 'Xác nhận đặt hàng'}
          </button>
          <p className="help">
            Giá và phí cuối cùng do máy chủ xác định. Tồn kho không đủ sẽ giữ nguyên giỏ và báo từng
            mặt hàng.
          </p>
          {!demo && (
            <Link className="text-link" href="/tai-khoan">
              Đăng nhập trước khi đặt hàng
            </Link>
          )}
        </form>
      </div>
    </>
  );
}
