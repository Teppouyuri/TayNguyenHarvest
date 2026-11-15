import type { Metadata } from 'next';
import { Header, Footer } from '@/components/header';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import './globals.css';
export const metadata: Metadata = {
  title: { default: 'Tây Nguyên Harvest — Từ vườn đến bếp', template: '%s | Tây Nguyên Harvest' },
  description:
    'Khám phá nông sản cao nguyên, câu chuyện nhà vườn và hành trình từ đất đỏ bazan đến bữa cơm nhà. Đồ án minh họa.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <a href="#main" className="skip-link">
          Đến nội dung chính
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
