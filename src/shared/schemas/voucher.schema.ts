import { z } from "zod";

export const voucherItemSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
});

export const applyVoucherSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Masukkan kode voucher promo")
    .max(32, "Kode voucher terlalu panjang")
    .transform((v) => v.toUpperCase()),
  items: z.array(voucherItemSchema).min(1, "Keranjang masih kosong"),
});

export type ApplyVoucherInput = z.infer<typeof applyVoucherSchema>;
