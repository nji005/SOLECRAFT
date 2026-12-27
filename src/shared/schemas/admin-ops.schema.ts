import { z } from "zod";

export const sizeGuideRowSchema = z.object({
  us: z.string().trim().min(1, "US size is required").max(16),
  uk: z.string().trim().min(1, "UK size is required").max(16),
  eu: z.string().trim().min(1, "EU size is required").max(16),
  cm: z.string().trim().min(1, "CM length is required").max(16),
});

export const adminBrandSchema = z.object({
  name: z.string().trim().min(2, "Brand name is required").max(80),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .max(100)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug may only contain lowercase letters, numbers, and hyphens"
    ),
  logoUrl: z.string().trim().max(500).optional().nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  unitNote: z.string().trim().max(240).optional().default(""),
  fitNotes: z.string().trim().max(400).optional().default(""),
  rows: z
    .array(sizeGuideRowSchema)
    .min(1, "Add at least one size conversion row"),
});

export type AdminBrandInput = z.infer<typeof adminBrandSchema>;

export const adminCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(100),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .max(120)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug may only contain lowercase letters, numbers, and hyphens"
    ),
  description: z.string().trim().max(1000).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  parentId: z.string().trim().optional().nullable(),
});

export type AdminCategoryInput = z.infer<typeof adminCategorySchema>;

export const adminOrderUpdateSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  status: z.enum([
    "PENDING",
    "PAID",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
    "EXPIRED",
  ]),
  courier: z.string().trim().max(80).optional().nullable(),
  trackingNumber: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export type AdminOrderUpdateInput = z.infer<typeof adminOrderUpdateSchema>;

export const adminVoucherSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, "Voucher code must be at least 3 characters")
      .max(40)
      .transform((v) => v.toUpperCase().replace(/\s+/g, "")),
    description: z.string().trim().max(400).optional().nullable(),
    discountType: z.enum(["PERCENTAGE", "FIXED"]),
    discountValue: z.number().int().min(1, "Discount value must be positive"),
    minPurchase: z.number().int().min(0).default(0),
    maxDiscount: z.number().int().min(1000).nullable().optional(),
    quota: z.number().int().min(1, "Quota must be at least 1"),
    startsAt: z.string().min(1, "Start date is required"),
    expiresAt: z.string().min(1, "Expiry date is required"),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) =>
      data.discountType !== "PERCENTAGE" || data.discountValue <= 100,
    {
      message: "Percentage discount cannot exceed 100%",
      path: ["discountValue"],
    }
  )
  .refine(
    (data) => new Date(data.expiresAt).getTime() > new Date(data.startsAt).getTime(),
    {
      message: "Expiry date must be later than start date",
      path: ["expiresAt"],
    }
  );

export type AdminVoucherInput = z.infer<typeof adminVoucherSchema>;

export const adminBannerSchema = z.object({
  title: z.string().trim().min(2, "Banner title is required").max(160),
  subtitle: z.string().trim().max(400).optional().nullable(),
  badgeText: z.string().trim().max(80).optional().nullable(),
  ctaLabel: z.string().trim().max(60).optional().nullable(),
  ctaHref: z.string().trim().max(240).optional().nullable(),
  imageUrl: z.string().trim().min(1, "Banner image is required"),
  publicId: z.string().trim().optional().nullable(),
  placement: z.enum(["HERO", "PROMO", "COLLECTION"]).default("HERO"),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export type AdminBannerInput = z.infer<typeof adminBannerSchema>;
