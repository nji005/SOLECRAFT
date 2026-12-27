import { z } from "zod";

export const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Masukkan alamat email Anda")
    .email("Format email tidak valid"),
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;
