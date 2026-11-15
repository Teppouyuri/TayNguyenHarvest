'use client';
import { useState } from 'react';
import { Plus, Minus, ShoppingBag, Check } from 'lucide-react';
import { type Product, money } from '@/lib/catalog';
import { addItem } from './cart-store';
export function ProductDetail({ product: p }: { product: Product }) {
  const [variant, setVariant] = useState(p.variants[0]);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  return (
    <>
      <div className="variant-options" aria-label="Chọn quy cách">
        {p.variants.map((v) => (
          <button
            key={v.id}
            aria-pressed={v.id === variant.id}
            className={`variant-option ${v.id === variant.id ? 'active' : ''}`}
            onClick={() => {
              setVariant(v);
              setAdded(false);
            }}
          >
            {v.label}
          </button>
        ))}
      </div>
      <div className="price-large">{money(variant.price)}</div>
      <p className="help">
        {variant.stock} gói có thể đặt · Khối lượng cố định {variant.label}
      </p>
      <div className="detail-actions">
        <div className="quantity">
          <button aria-label="Giảm số lượng" onClick={() => setQuantity(Math.max(1, quantity - 1))}>
            <Minus size={15} />
          </button>
          <span>{quantity}</span>
          <button
            aria-label="Tăng số lượng"
            onClick={() => setQuantity(Math.min(50, quantity + 1))}
          >
            <Plus size={15} />
          </button>
        </div>
        <button
          className="button"
          onClick={() => {
            addItem(variant.id, quantity);
            setAdded(true);
          }}
        >
          {added ? <Check size={18} /> : <ShoppingBag size={18} />}{' '}
          {added ? 'Đã thêm vào giỏ' : 'Thêm vào giỏ'}
        </button>
      </div>
      <p className="help" role="status">
        {added ? 'Hàng vẫn chưa được giữ chỗ. ' : ''}Tồn kho được kiểm tra khi hệ thống chấp nhận
        đơn.
      </p>
    </>
  );
}
export function PrintButton() {
  return (
    <button className="button secondary print-button" onClick={() => window.print()}>
      In trang QR
    </button>
  );
}
