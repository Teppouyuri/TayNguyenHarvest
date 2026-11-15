import 'server-only';
import { DemoEngine } from '@/lib/demo-engine';
import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';
const scope = globalThis as typeof globalThis & { harvestDemo?: DemoEngine };
export const demo = () => scope.harvestDemo ?? (scope.harvestDemo = new DemoEngine());
export async function guest() {
  const jar = await cookies();
  let id = jar.get('harvest-demo')?.value;
  if (!id || !/^guest-[0-9a-f-]{36}$/.test(id)) {
    id = `guest-${randomUUID()}`;
    jar.set('harvest-demo', id, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 86400,
    });
  }
  return id;
}
