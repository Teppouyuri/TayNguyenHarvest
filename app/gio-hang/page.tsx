import { Checkout } from '@/components/checkout';
import { getProducts } from '@/lib/server/catalog';
import { configured } from '@/lib/server/supabase';
export default async function Cart() {
  return (
    <div className="page">
      <div className="page-header">
        <span className="section-kicker">Từ vườn đến bếp</span>
        <h1>Giỏ hàng của bạn</h1>
        <p>Chút tươi ngon cho hôm nay, chút yêu thương cho bữa cơm nhà.</p>
      </div>
      <Checkout products={await getProducts()} demo={!configured()} />
    </div>
  );
}
