import { z } from "zod";

export const addressSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, "Label alamat minimal 2 karakter")
    .max(40, "Label alamat terlalu panjang"),
  recipientName: z
    .string()
    .trim()
    .min(2, "Nama penerima wajib diisi")
    .max(80, "Nama penerima terlalu panjang"),
  phone: z
    .string()
    .trim()
    .min(8, "Masukkan nomor telepon yang valid")
    .max(20, "Nomor telepon terlalu panjang"),
  streetAddress: z
    .string()
    .trim()
    .min(8, "Alamat jalan lengkap wajib diisi")
    .max(250, "Alamat jalan terlalu panjang"),
  city: z
    .string()
    .trim()
    .min(2, "Kota/Kabupaten wajib diisi")
    .max(80, "Nama kota terlalu panjang"),
  province: z
    .string()
    .trim()
    .min(2, "Provinsi wajib diisi")
    .max(80, "Nama provinsi terlalu panjang"),
  postalCode: z
    .string()
    .trim()
    .min(5, "Kode pos minimal 5 digit")
    .max(10, "Kode pos terlalu panjang"),
  notes: z.string().trim().max(200).optional().or(z.literal("")),
  isDefault: z.boolean().optional().default(false),
});

export type AddressInput = z.infer<typeof addressSchema>;

export const updateAddressSchema = addressSchema.extend({
  id: z.string().min(1, "ID alamat wajib diisi"),
});

export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
