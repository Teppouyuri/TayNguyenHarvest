import { AuthForm } from '@/components/auth-form';
import { configured, supabase } from '@/lib/server/supabase';
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string; confirmed?: string; error?: string }>;
}) {
  const query = await searchParams;
  let email: string | undefined;
  if (configured()) {
    const {
      data: { user },
    } = await (await supabase()).auth.getUser();
    email = user?.email;
  }
  return (
    <div className="page">
      <div className="page-header" style={{ textAlign: 'center' }}>
        <span className="section-kicker" style={{ justifyContent: 'center' }}>
          Chào bạn ghé vườn
        </span>
        <h1>Tài khoản của bạn</h1>
      </div>
      {query.confirmed === '1' && (
        <div className="notice auth-panel">
          Địa chỉ email đã được xác nhận. Bạn có thể đăng nhập.
        </div>
      )}
      {query.error && (
        <div className="error auth-panel">
          Liên kết xác nhận không hợp lệ hoặc đã hết hạn. Gửi lại email xác nhận hoặc yêu cầu đặt
          lại mật khẩu.
        </div>
      )}
      <AuthForm enabled={configured()} reset={query.reset === '1'} user={email} />
    </div>
  );
}
