'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="page">
      <h1>Chưa thể tải khu vườn.</h1>
      <p>Kiểm tra kết nối và cấu hình Supabase, rồi thử lại.</p>
      <button onClick={reset} className="button">
        Thử lại
      </button>
    </div>
  );
}
