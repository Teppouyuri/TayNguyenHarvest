'use server';
import { randomUUID } from 'node:crypto';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { supabase, identity } from '@/lib/server/supabase';
const message = (e: unknown) => (e instanceof Error ? e.message : 'Không thể thực hiện thao tác.');
export async function authAction(_: string, form: FormData) {
  try {
    const db = await supabase();
    const mode = String(form.get('mode'));
    if (mode === 'logout') {
      await db.auth.signOut();
      revalidatePath('/');
      return 'Đã đăng xuất.';
    }
    const email = z.email().parse(form.get('email'));
    const password = String(form.get('password') ?? '');
    const origin =
      process.env.APP_URL ||
      new URL((await headers()).get('origin') || 'http://localhost:3000').origin;
    if (mode === 'resend') {
      const { error } = await db.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: `${origin}/auth/callback` },
      });
      if (error) throw error;
      return 'Nếu tài khoản đang chờ xác nhận, liên kết mới sẽ được gửi qua email.';
    }
    if (mode === 'reset') {
      const { error } = await db.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/auth/callback?next=reset`,
      });
      if (error) throw error;
      return 'Nếu tài khoản tồn tại, liên kết đặt lại mật khẩu sẽ được gửi qua email.';
    }
    if (mode === 'update') {
      z.string().min(10).max(100).parse(password);
      const {
        data: { user },
      } = await db.auth.getUser();
      if (!user) throw Error('Mở liên kết đặt lại mật khẩu từ email trước.');
      const { error } = await db.auth.updateUser({ password });
      if (error) throw error;
      return 'Đã cập nhật mật khẩu.';
    }
    z.string().min(10).max(100).parse(password);
    if (mode === 'signup') {
      const { error } = await db.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${origin}/auth/callback` },
      });
      if (error) throw error;
      return 'Kiểm tra email để xác nhận tài khoản. Tài khoản mới luôn là khách hàng.';
    }
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) throw error;
    revalidatePath('/');
    return 'Đã đăng nhập. Bạn có thể đặt hàng hoặc xem đơn của mình.';
  } catch (e) {
    return message(e);
  }
}
export async function inquire(_: string, form: FormData) {
  try {
    const { db } = await identity();
    const pid = z.string().min(1).max(100).parse(form.get('product'));
    const body = z.string().trim().min(5).max(2000).parse(form.get('message'));
    const { error } = await db.rpc('send_inquiry', { pid, body });
    if (error) throw error;
    revalidatePath('/don-hang');
    return 'Đã gửi câu hỏi riêng. Xem phản hồi trong trang đơn hàng.';
  } catch (e) {
    return message(e);
  }
}
export async function manage(_: string, form: FormData) {
  try {
    const { db } = await identity('admin');
    const action = z
      .enum([
        'inventory',
        'product',
        'fulfillment',
        'approve',
        'reject',
        'details',
        'price',
        'cancel',
      ])
      .parse(form.get('action'));
    const payload: Record<string, unknown> = {
      id: z.string().min(1).max(100).parse(form.get('id')),
    };
    if (action === 'inventory')
      payload.quantity = z.coerce.number().int().min(0).max(100000).parse(form.get('quantity'));
    if (action === 'product') payload.published = form.get('published') === 'true';
    if (action === 'fulfillment')
      payload.status = z.enum(['packing', 'shipped', 'completed']).parse(form.get('status'));
    if (action === 'details') {
      payload.name = z.string().trim().min(3).max(100).parse(form.get('name'));
      payload.description = z.string().trim().min(10).max(2000).parse(form.get('description'));
    }
    if (action === 'price')
      payload.price = z.coerce.number().int().min(1000).max(10000000).parse(form.get('price'));
    let copied: string | undefined;
    if (action === 'approve') {
      const { data: d, error: readError } = await db
        .from('product_drafts')
        .select('*')
        .eq('id', payload.id)
        .eq('status', 'pending')
        .single();
      if (readError || !d) throw Error('Bản nháp không còn chờ duyệt.');
      if (d.payload.image) {
        const { data: file, error: downloadError } = await db.storage
          .from('draft-images')
          .download(d.payload.image);
        if (downloadError || !file) throw Error('Không thể đọc ảnh nháp.');
        copied = `approved/${d.id}-${randomUUID()}.${d.payload.image.split('.').at(-1)}`;
        const { error: uploadError } = await db.storage
          .from('product-images')
          .upload(copied, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        payload.image = db.storage.from('product-images').getPublicUrl(copied).data.publicUrl;
      }
    }
    const { error } =
      action === 'cancel'
        ? await db.rpc('cancel_order', { oid: payload.id })
        : await db.rpc('admin_manage', { action, payload });
    if (error && copied) await db.storage.from('product-images').remove([copied]);
    if (error) throw error;
    revalidatePath('/quan-tri');
    revalidatePath('/');
    return 'Đã cập nhật.';
  } catch (e) {
    return message(e);
  }
}
export async function draft(_: string, form: FormData) {
  try {
    const { db, user } = await identity('farmer');
    const payload = z
      .object({
        name: z.string().min(3).max(100),
        category: z.enum(['Bơ', 'Sầu riêng', 'Chuối', 'Cà phê', 'Rau củ', 'Hồ tiêu']),
        origin: z.string().min(3).max(100),
        description: z.string().min(10).max(2000),
        price: z.coerce.number().int().min(1000).max(10000000),
      })
      .parse(Object.fromEntries(form));
    let image: string | undefined;
    const file = form.get('image');
    if (file instanceof File && file.size) {
      if (file.size > 5 * 1024 * 1024) throw Error('Ảnh tối đa 5 MB.');
      const extensions: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
      };
      const extension = extensions[file.type];
      if (!extension) throw Error('Chỉ hỗ trợ JPEG, PNG hoặc WebP.');
      image = `${user.id}/${randomUUID()}.${extension}`;
      const { error: uploadError } = await db.storage
        .from('draft-images')
        .upload(image, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
    }
    const { error } = await db.rpc('submit_draft', {
      payload: { ...payload, ...(image ? { image } : {}) },
    });
    if (error && image) await db.storage.from('draft-images').remove([image]);
    if (error) throw error;
    revalidatePath('/nha-vuon/quan-ly');
    return 'Đã gửi bản nháp để quản trị viên duyệt.';
  } catch (e) {
    return message(e);
  }
}
export async function reply(_: string, form: FormData) {
  try {
    const { db, role } = await identity();
    if (!['farmer', 'admin'].includes(role)) throw Error('Không có quyền phản hồi.');
    const iid = z.uuid().parse(form.get('id'));
    const body = z.string().trim().min(1).max(2000).parse(form.get('reply'));
    const { error } = await db.rpc('reply_inquiry', { iid, body });
    if (error) throw error;
    revalidatePath('/nha-vuon/quan-ly');
    revalidatePath('/quan-tri');
    return 'Đã gửi phản hồi.';
  } catch (e) {
    return message(e);
  }
}
