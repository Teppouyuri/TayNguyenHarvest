import { z } from 'zod';
export const checkoutSchema = z.object({
  key: z.string().uuid(),
  items: z
    .array(
      z.object({ variant: z.string().min(1).max(100), quantity: z.number().int().min(1).max(50) }),
    )
    .min(1)
    .max(24),
  method: z.enum(['pickup', 'standard', 'express']),
  zone: z.enum(['buon-ma-thuot', 'dak-lak', 'nationwide']),
  payment: z.enum(['cod', 'online']),
  address: z.string().trim().min(8).max(500),
  name: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^(0|\+84)[0-9]{9,10}$/),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export const deliveryRules = {
  pickup: {
    base: 0,
    perKg: 0,
    maxGrams: 50000,
    zones: ['buon-ma-thuot', 'dak-lak', 'nationwide'],
    perishable: true,
    cod: true,
  },
  standard: {
    base: 25000,
    perKg: 3000,
    maxGrams: 20000,
    zones: ['buon-ma-thuot', 'dak-lak', 'nationwide'],
    perishable: false,
    cod: true,
  },
  express: {
    base: 20000,
    perKg: 2000,
    maxGrams: 10000,
    zones: ['buon-ma-thuot'],
    perishable: true,
    cod: false,
  },
};
export function deliveryFee(
  method: keyof typeof deliveryRules,
  zone: string,
  grams: number,
  perishable: boolean,
  payment: string,
  rules = deliveryRules,
) {
  const r = rules[method];
  if (!r.zones.includes(zone)) throw new Error('Phương thức này không phục vụ khu vực đã chọn.');
  if (grams > r.maxGrams) throw new Error(`Đơn vượt giới hạn ${r.maxGrams / 1000} kg.`);
  if (perishable && !r.perishable)
    throw new Error('Hàng tươi cần nhận tại điểm hoặc giao nhanh nội thành Buôn Ma Thuột.');
  if (payment === 'cod' && !r.cod)
    throw new Error('Giao nhanh chỉ hỗ trợ thanh toán trực tuyến thử nghiệm.');
  return r.base + Math.max(0, Math.ceil(grams / 1000) - 1) * r.perKg;
}
