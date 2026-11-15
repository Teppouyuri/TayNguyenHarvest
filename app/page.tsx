import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, Sprout, Truck, QrCode, HandHeart } from 'lucide-react';
import { Catalog } from '@/components/catalog';
import { getProducts } from '@/lib/server/catalog';
export default async function Home() {
  const products = await getProducts();
  return (
    <>
      <section className="hero">
        <Image
          className="hero-image"
          src="/images/hero.jpg"
          alt="Thu hoạch rau tại vườn — ảnh minh họa của Zen Chung"
          fill
          sizes="100vw"
          priority
        />
        <div className="hero-shade" />
        <div className="hero-content section-wrap">
          <div className="hero-season">
            <span /> Gửi bạn một mùa lành
          </div>
          <h1>
            Hương vị cao nguyên,
            <br />
            trọn lành từ gốc.
          </h1>
          <p>
            Từ những khu vườn trên đất đỏ bazan,
            <br />
            chúng tôi mang mùa vụ đến gần căn bếp nhà bạn.
          </p>
          <Link href="#san-pham" className="button hero-cta">
            Khám phá nông sản <ArrowUpRight size={19} />
          </Link>
          <div className="hero-caption">
            <span className="small-line" /> Từ vườn đến bếp, thêm gần nhau.
          </div>
        </div>
        <div className="hero-stamp">
          <Sprout size={31} />
          <span>
            Đất lành
            <br />
            Mùa ngọt
          </span>
        </div>
        <div className="hero-credit">Ảnh minh họa · Zen Chung / Pexels</div>
      </section>
      <div className="promise-strip section-wrap">
        <div>
          <Sprout />
          <span>
            <strong>Chọn từ nhà vườn</strong>
            <small>Biết nơi nông sản bắt đầu</small>
          </span>
        </div>
        <div>
          <QrCode />
          <span>
            <strong>Mỗi mùa, một câu chuyện</strong>
            <small>Quét QR, khám phá hành trình</small>
          </span>
        </div>
        <div>
          <Truck />
          <span>
            <strong>Giao nhận linh hoạt</strong>
            <small>Nhận tại điểm hoặc giao tận nơi</small>
          </span>
        </div>
        <div>
          <HandHeart />
          <span>
            <strong>Kết nối người trồng</strong>
            <small>Gửi câu hỏi riêng đến nhà vườn</small>
          </span>
        </div>
      </div>
      <Catalog products={products} />
      <section className="story-band section-wrap">
        <div className="story-image">
          <Image
            src="/images/vegetables.jpg"
            alt="Giỏ rau củ — ảnh minh họa"
            fill
            sizes="(max-width: 700px) 100vw, 45vw"
          />
        </div>
        <div className="story-copy">
          <span className="section-kicker">Người giữ mùa xanh</span>
          <h2>
            Đằng sau nông sản ngon
            <br />
            là một người làm vườn.
          </h2>
          <p>
            Một mùa vụ không chỉ có nắng và mưa. Còn có đôi bàn tay chăm chút, những ngày đợi trái
            chín, và niềm vui khi thành quả được sẻ chia.
          </p>
          <Link href="/nha-vuon" className="button">
            Ghé thăm nhà vườn <ArrowUpRight size={18} />
          </Link>
          <small>Nhân vật và câu chuyện hư cấu phục vụ đồ án.</small>
        </div>
      </section>
      <section className="closing-note section-wrap">
        <Sprout size={30} />
        <h2>Ăn theo mùa. Hiểu từ gốc.</h2>
        <p>Một lựa chọn nhỏ, thêm một kết nối với đất và người trồng.</p>
        <Link href="/cau-chuyen" className="text-link">
          Khám phá hành trình nông sản <ArrowUpRight size={17} />
        </Link>
      </section>
    </>
  );
}
