import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
export const configured = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (Boolean(url) !== Boolean(key))
    throw Error('Cần điền cả URL và khóa công khai Supabase, hoặc để trống cả hai cho mô phỏng.');
  return Boolean(url && key);
};
export async function supabase() {
  if (!configured()) throw Error('Cần cấu hình Supabase trong .env.local.');
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(values) {
          try {
            values.forEach(({ name, value, options }) => jar.set(name, value, options));
          } catch {
            /* Server components cannot set cookies; proxy refreshes them. */
          }
        },
      },
    },
  );
}
export function privileged() {
  if (!configured() || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw Error('Thiếu cấu hình máy chủ.');
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export async function identity(role?: 'admin' | 'farmer') {
  const db = await supabase();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) throw Error('Vui lòng đăng nhập.');
  const { data: profile } = await db.from('profiles').select('role').eq('id', user.id).single();
  if (role && profile?.role !== role) throw Error('Bạn không có quyền thực hiện thao tác này.');
  return { db, user, role: profile?.role ?? 'customer' };
}
