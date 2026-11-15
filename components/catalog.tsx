'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Search,
  Plus,
  SlidersHorizontal,
  MapPin,
  Check,
  ArrowUpRight,
  Sprout,
  Coffee,
  Leaf,
  Cherry,
  CircleDot,
  Apple,
} from 'lucide-react';
import { categories, money, type Product, type Category } from '@/lib/catalog';
import { addItem } from './cart-store';
const icons = [Sprout, Apple, Cherry, Leaf, Coffee, Sprout, CircleDot];
export function Catalog({ products }: { products: Product[] }) {
  const [category, setCategory] = useState<Category>('Tất cả');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('featured');
  const [added, setAdded] = useState('');
  const filtered = useMemo(() => {
    const normalize = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .toLowerCase();
    const rows = products.filter(
      (p) =>
        (category === 'Tất cả' || p.category === category) &&
        normalize(p.name + ' ' + p.origin).includes(normalize(query)),
    );
    return sort === 'featured'
      ? rows
      : rows.sort((a, b) =>
          sort === 'asc'
            ? a.variants[0].price - b.variants[0].price
            : b.variants[0].price - a.variants[0].price,
        );
  }, [category, query, sort, products]);
  return (
    <section id="san-pham" className="catalog section-wrap">
      <div className="section-heading">
        <div>
          <span className="section-kicker">
            <span /> Tươi lành từ cao nguyên
          </span>
          <h2>Mùa này, vườn có gì?</h2>
          <p>Chọn chút hương vị đất đỏ cho căn bếp của bạn.</p>
        </div>
        <Link className="text-link" href="/nha-vuon">
          Gặp người trồng <ArrowUpRight size={18} />
        </Link>
      </div>
      <div className="catalog-toolbar">
        <div className="categories" aria-label="Danh mục nông sản">
          {categories.map((cat, i) => {
            const Icon = icons[i];
            return (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                aria-pressed={cat === category}
                className={cat === category ? 'category active' : 'category'}
              >
                <Icon size={17} />
                {cat}
              </button>
            );
          })}
        </div>
        <label className="search">
          <Search size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nông sản..."
            aria-label="Tìm nông sản"
          />
        </label>
      </div>
      <div className="result-row">
        <span>{filtered.length} nông sản dành cho bạn</span>
        <label>
          <SlidersHorizontal size={15} />
          <select
            aria-label="Sắp xếp sản phẩm"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="featured">Đề xuất từ vườn</option>
            <option value="asc">Giá tăng dần</option>
            <option value="desc">Giá giảm dần</option>
          </select>
        </label>
      </div>
      <div className="product-grid">
        {filtered.map((p, i) => (
          <article className="product-card" key={p.id}>
            <Link href={`/san-pham/${p.id}`} className="product-photo">
              <Image
                src={p.image}
                alt={`${p.name} — ảnh minh họa`}
                fill
                sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 25vw"
              />
              <span className="product-badge">
                {i === 0 ? 'Vườn tuyển chọn' : p.category === 'Cà phê' ? 'Rang mộc' : 'Theo mùa'}
              </span>
              <span className="photo-link">
                <ArrowUpRight size={20} />
              </span>
            </Link>
            <div className="product-info">
              <p className="origin">
                <MapPin size={12} />
                {p.origin}
              </p>
              <h3>
                <Link href={`/san-pham/${p.id}`}>{p.name}</Link>
              </h3>
              <p className="product-note">{p.note}</p>
              <div className="product-bottom">
                <div>
                  <strong>{money(p.variants[0].price)}</strong>
                  <span> / {p.variants[0].label}</span>
                </div>
                <button
                  aria-label={`Thêm ${p.name} vào giỏ`}
                  className="add-button"
                  onClick={() => {
                    addItem(p.variants[0].id);
                    setAdded(p.id);
                    setTimeout(() => setAdded(''), 1800);
                  }}
                >
                  {added === p.id ? <Check size={18} /> : <Plus size={19} />}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!filtered.length && (
        <div className="empty">
          <Sprout size={40} />
          <h3>Chưa tìm thấy nông sản</h3>
          <p>Thử tên khác hoặc chọn một danh mục khác nhé.</p>
          <button
            className="button"
            onClick={() => {
              setQuery('');
              setCategory('Tất cả');
            }}
          >
            Xem tất cả
          </button>
        </div>
      )}
      <div className="catalog-foot">
        <span>Giá và mùa vụ là dữ liệu minh họa cho đồ án.</span>
        <span role="status" aria-live="polite">
          {added ? 'Đã thêm vào giỏ. Hàng chưa được giữ chỗ.' : ''}
        </span>
      </div>
    </section>
  );
}
