import 'server-only';
import { products, type Product } from '@/lib/catalog';
import { configured, supabase } from './supabase';
export async function getProducts(): Promise<Product[]> {
  if (!configured()) return products;
  const db = await supabase();
  const { data, error } = await db.from('products').select('*, variants(*)').eq('published', true);
  if (error) throw Error('Không thể tải danh mục. Kiểm tra migration và kết nối Supabase.');
  return (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    origin: p.origin,
    farmer: p.farmer_id,
    image: p.image,
    note: p.note,
    description: p.description,
    perishable: p.perishable,
    variants: p.variants.map((v: Record<string, unknown>) => ({
      id: v.id,
      label: v.label,
      grams: v.grams,
      price: v.price,
      stock: v.available,
    })),
  })) as Product[];
}
