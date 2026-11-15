'use client';
import { useActionState, useState } from 'react';
import Link from 'next/link';
import { authAction } from '@/app/actions';
export function AuthForm({
  enabled,
  reset,
  user,
}: {
  enabled: boolean;
  reset: boolean;
  user?: string;
}) {
  const [mode, setMode] = useState(reset ? 'update' : 'login');
  const [state, action, pending] = useActionState(authAction, '');
  return (
    <div className="panel auth-panel">
      {!enabled && (
        <div className="notice warning">
          Chưa kết nối Supabase Auth. Điền biến môi trường tại máy để bật đăng nhập. Không có mật
          khẩu mẫu.
        </div>
      )}
      {user && <div className="notice">Đang đăng nhập: {user}</div>}
      <div className="form-tabs">
        {[
          ['login', 'Đăng nhập'],
          ['signup', 'Đăng ký'],
          ['reset', 'Quên mật khẩu'],
          ['resend', 'Gửi lại xác nhận'],
          ...(reset ? [['update', 'Mật khẩu mới']] : []),
        ].map(([id, label]) => (
          <button key={id} className={mode === id ? 'active' : ''} onClick={() => setMode(id)}>
            {label}
          </button>
        ))}
      </div>
      <form action={action} className="form-stack">
        <input type="hidden" name="mode" value={mode} />
        <label>
          Email
          <input type="email" name="email" autoComplete="email" required defaultValue={user} />
        </label>
        {!['reset', 'resend'].includes(mode) && (
          <label>
            Mật khẩu
            <input
              type="password"
              name="password"
              minLength={10}
              maxLength={100}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
            <span className="help">Tối thiểu 10 ký tự. Mật khẩu do Supabase Auth quản lý.</span>
          </label>
        )}
        <button className="button" disabled={!enabled || pending}>
          {pending
            ? 'Đang xử lý...'
            : mode === 'signup'
              ? 'Tạo tài khoản khách hàng'
              : mode === 'resend'
                ? 'Gửi lại email xác nhận'
                : mode === 'reset'
                  ? 'Gửi liên kết đặt lại'
                  : mode === 'update'
                    ? 'Lưu mật khẩu mới'
                    : 'Đăng nhập'}
        </button>
        {state && (
          <p className="notice" role="status">
            {state}
          </p>
        )}
      </form>
      {user && (
        <form action={action} style={{ marginTop: 18 }}>
          <input type="hidden" name="mode" value="logout" />
          <button className="button secondary" disabled={pending}>
            Đăng xuất
          </button>
        </form>
      )}
      <p className="help" style={{ marginTop: 20 }}>
        Quyền nhà vườn và quản trị viên được cấp bởi người quản lý hệ thống.
      </p>
      <Link href="/don-hang" className="text-link">
        Xem đơn hàng của tôi
      </Link>
    </div>
  );
}
