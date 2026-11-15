'use client';
import { useActionState } from 'react';
import { inquire } from '@/app/actions';
export function InquiryForm({ product }: { product: string }) {
  const [state, action, pending] = useActionState(inquire, '');
  return (
    <form action={action} className="panel form-stack inquiry">
      <h3>Hỏi riêng nhà vườn</h3>
      <p className="help">
        Cần đăng nhập. Chỉ bạn, nhà vườn phụ trách và quản trị viên được đọc nội dung.
      </p>
      <input type="hidden" name="product" value={product} />
      <label>
        Câu hỏi của bạn
        <textarea
          name="message"
          minLength={5}
          maxLength={2000}
          required
          placeholder="Ví dụ: Khi nhận bơ, tôi nên bảo quản thế nào?"
        />
      </label>
      <button className="button" disabled={pending}>
        {pending ? 'Đang gửi...' : 'Gửi câu hỏi'}
      </button>
      <p role="status">{state}</p>
    </form>
  );
}
