import { z } from "zod";

export const productImageInputSchema = z.object({
  id: z.string().optional(),
  url: z.string().min(1, "Image URL is required"),
  publicId: z.string().min(1, "Image publicId is required"),
  altText: z.string().max(160).optional().nullable(),
  sortOrder: z.number().int().min(0).default(0),
  isPrimary: z.boolean().default(false),
});

export type ProductImageInput = z.infer<typeof productImageInputSchema>;

export const productVariantInputSchema = z.object({
  id: z.string().optional(),
  sizeEu: z.string().trim().min(1, "EU size is required").max(16),
  sizeUs: z.string().trim().min(1, "US size is required").max(16),
  sizeUk: z.string().trim().max(16).optional().default(""),
  sizeCm: z.string().trim().max(16).optional().default(""),
  price: z.number().int().min(10000, "Price must be at least Rp 10.000"),
  compareAtPrice: z.number().int().min(10000).nullable().optional(),
  stock: z.number().int().min(0, "Stock cannot be negative"),
  availabilityType: z.enum(["READY_STOCK", "PRE_ORDER"]),
  poEtaDays: z.number().int().min(1).max(60).nullable().optional(),
});

export type ProductVariantInput = z.infer<typeof productVariantInputSchema>;

export const adminProductSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Product name must be at least 3 characters")
      .max(160),
    sku: z
      .string()
      .trim()
      .min(3, "Style Code / SKU is required")
      .max(60)
      .transform((v) => v.toUpperCase()),
    slug: z
      .string()
      .trim()
      .min(3, "URL slug is required")
      .max(180)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "URL slug can only contain lowercase letters, numbers, and hyphens"
      ),
    colorway: z.string().trim().min(2, "Colorway is required").max(120),
    gender: z.enum(["MEN", "WOMEN", "UNISEX", "KIDS"]),
    description: z.string().trim().min(10, "Description is required").max(4000),
    brandId: z.string().min(1, "Please select a brand"),
    categoryId: z.string().min(1, "Please select a category"),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    isBestSeller: z.boolean().default(false),
    images: z.array(productImageInputSchema).default([]),
    variants: z
      .array(productVariantInputSchema)
      .min(1, "Add at least one size variant")
      .refine(
        (list) => {
          const seen = new Set<string>();
          for (const v of list) {
            const key = v.sizeEu.trim().toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
          }
          return true;
        },
        { message: "Duplicate EU sizes found in variant matrix" }
      ),
  })
  .refine((data) => !data.isActive || data.images.length >= 1, {
    message:
      "Active sneakers must have at least 1 product photo before publishing.",
    path: ["images"],
  });

export type AdminProductInput = z.infer<typeof adminProductSchema>;
