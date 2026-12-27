import { z } from "zod";

function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(500, "URL terlalu panjang")
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || isSafeHttpUrl(v), {
    message: "URL bukti harus menggunakan tautan valid berprotokol http:// atau https://",
  });

export const createReturnRequestSchema = z
  .object({
    orderId: z.string().min(1, "ID pesanan wajib diisi"),
    type: z.enum(["SIZE_EXCHANGE", "RETURN_REFUND"]),
    reason: z
      .string()
      .trim()
      .min(10, "Jelaskan alasan pengajuan minimal 10 karakter")
      .max(1000, "Alasan terlalu panjang"),
    requestedSizeEu: z
      .string()
      .trim()
      .max(16)
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    evidenceImageUrl: optionalHttpUrlSchema,
  })
  .refine(
    (data) =>
      data.type !== "SIZE_EXCHANGE" ||
      (Boolean(data.requestedSizeEu) &&
        (data.requestedSizeEu?.length ?? 0) >= 2),
    {
      message: "Masukkan ukuran EU pengganti yang diinginkan",
      path: ["requestedSizeEu"],
    }
  );

export type CreateReturnRequestInput = z.infer<typeof createReturnRequestSchema>;

export const adminUpdateReturnSchema = z.object({
  returnRequestId: z.string().min(1, "ID pengajuan wajib diisi"),
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "COMPLETED"]),
  adminNote: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export type AdminUpdateReturnInput = z.infer<typeof adminUpdateReturnSchema>;
