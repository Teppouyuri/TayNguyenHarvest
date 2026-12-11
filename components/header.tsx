'use client';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingBag, UserRound, Menu, X, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { useCart } from './cart-store';
export function Header() {
  const cart = useCart();
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="topbar">
        Từ đất đỏ bazan, gửi một mùa lành đến bạn{' '}
        <span>Đồ án trải nghiệm · Không giao dịch thật</span>
      </div>
      <header className="header">
        <div className="nav-wrap">
          <Link href="/" className="brand" aria-label="Tây Nguyên Harvest — Trang chủ">
            <Image src="/logo.svg" width={49} height={49} alt="" />
            <span>
              Tây Nguyên<small>Harvest</small>
            </span>
          </Link>
          <nav aria-label="Điều hướng chính" className={open ? 'nav open' : 'nav'}>
            <Link href="/#san-pham" onClick={() => setOpen(false)}>
              Nông sản
            </Link>
            <Link href="/nha-vuon" onClick={() => setOpen(false)}>
              Nhà vườn
            </Link>
            <Link href="/cau-chuyen" onClick={() => setOpen(false)}>
              Chuyện mùa vụ
            </Link>
            <Link href="/viet-nam" onClick={() => setOpen(false)}>
              Việt Nam
            </Link>
            <Link href="/don-hang" onClick={() => setOpen(false)}>
              Đơn hàng
            </Link>
          </nav>
          <div className="nav-actions">
            <Link href="/tai-khoan" aria-label="Tài khoản" className="icon-button">
              <UserRound size={21} />
            </Link>
            <Link
              href="/gio-hang"
              className="bag"
              aria-label={`Giỏ hàng, ${cart.reduce((s, i) => s + i.quantity, 0)} sản phẩm`}
            >
              <ShoppingBag size={21} />
              <span className="bag-label">Giỏ hàng</span>
              <b>{cart.reduce((s, i) => s + i.quantity, 0)}</b>
            </Link>
            <button
              className="mobile-menu icon-button"
              aria-label={open ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="footer-inner">
        <div>
          <Link className="brand" href="/">
            <Image src="/logo.svg" width={45} height={45} alt="" />
            <span>
              Tây Nguyên<small>Harvest</small>
            </span>
          </Link>
          <p>
            Một chút cao nguyên.
            <br />
            Một bữa cơm thêm lành.
          </p>
        </div>
        <div>
          <h3>Ghé thăm</h3>
          <Link href="/#san-pham">Nông sản theo mùa</Link>
          <Link href="/nha-vuon">Những người làm vườn</Link>
          <Link href="/viet-nam">Giới thiệu Việt Nam</Link>
          <Link href="/cau-chuyen">
            Câu chuyện của chúng tôi <ArrowUpRight size={14} />
          </Link>
        </div>
        <div>
          <h3>Dành cho bạn</h3>
          <Link href="/don-hang">Theo dõi đơn hàng</Link>
          <Link href="/nha-vuon/quan-ly">Góc nhà vườn</Link>
          <Link href="/quan-tri">Quản trị</Link>
          <Link href="/nguon-anh">Nguồn ảnh & ghi nhận</Link>
        </div>
      </div>
      <div className="footer-bottom">
        © 2026 Tây Nguyên Harvest · Đồ án thương mại điện tử
        <span>Ảnh minh họa · Nhà vườn hư cấu · Không có chứng nhận hữu cơ được xác minh</span>
      </div>
    </footer>
  );
}
