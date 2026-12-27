import { z } from "zod";

function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const optionalPhotoUrlSchema = z
  .string()
  .trim()
  .max(500, "URL foto terlalu panjang")
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || isSafeHttpUrl(v), {
    message: "URL foto harus menggunakan tautan valid berprotokol http:// atau https://",
  });

export const createReviewSchema = z.object({
  orderId: z.string().min(1, "ID pesanan wajib diisi"),
  productId: z.string().min(1, "ID produk wajib diisi"),
  rating: z
    .number()
    .int()
    .min(1, "Rating minimal 1 bintang")
    .max(5, "Rating maksimal 5 bintang"),
  comment: z
    .string()
    .trim()
    .min(10, "Ulasan minimal 10 karakter")
    .max(1500, "Ulasan maksimal 1500 karakter"),
  photoUrl: optionalPhotoUrlSchema,
  photoPublicId: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

export const legitCheckPhotoSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "URL foto wajib diisi")
    .refine(isSafeHttpUrl, "URL foto harus berprotokol http:// atau https://"),
  publicId: z.string().min(1, "publicId foto wajib diisi"),
  caption: z.string().trim().max(140).optional().default(""),
});

export const adminLegitCheckSchema = z.object({
  orderId: z.string().min(1, "ID pesanan wajib diisi"),
  legitCheckNotes: z
    .string()
    .trim()
    .max(1500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  photos: z.array(legitCheckPhotoSchema).max(10).default([]),
  removedPublicIds: z.array(z.string()).optional().default([]),
});

export type AdminLegitCheckInput = z.infer<typeof adminLegitCheckSchema>;
