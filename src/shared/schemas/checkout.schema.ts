import { z } from "zod";
import {
  PAYMENT_METHOD_IDS,
  PAYMENT_METHODS,
  getPaymentMethodById,
  type PaymentMethodId,
} from "@/shared/types/payment";

export {
  PAYMENT_METHOD_IDS,
  PAYMENT_METHODS,
  getPaymentMethodById,
  type PaymentMethodId,
};

export const SHIPPING_METHOD_IDS = [
  "jne-yes",
  "sicepat-reg",
  "instant",
] as const;

export type ShippingMethodId = (typeof SHIPPING_METHOD_IDS)[number];

export interface ShippingMethodDefinition {
  id: ShippingMethodId;
  courier: string;
  title: string;
  description: string;
  summaryLabel: string;
  baseCost: number;
  freeThreshold?: number;
  readyStockOnly?: boolean;
}

export const SHIPPING_METHODS: ShippingMethodDefinition[] = [
  {
    id: "jne-yes",
    courier: "JNE YES",
    title: "JNE YES (1–2 Business Days) — Insured Double Box",
    description:
      "Priority air freight with full authenticity & transit coverage",
    summaryLabel: "Insured Shipping (JNE YES)",
    baseCost: 35000,
  },
  {
    id: "sicepat-reg",
    courier: "SiCepat REG",
    title: "SiCepat REG (2–4 Business Days) — Free over Rp 2.000.000",
    description: "Tracked nationwide delivery in protective outer carton",
    summaryLabel: "Insured Shipping (SiCepat REG)",
    baseCost: 20000,
    freeThreshold: 2000000,
  },
  {
    id: "instant",
    courier: "Instant Courier",
    title: "Instant Courier (GoSend / GrabExpress — Ready Stock Only)",
    description:
      "Same-day dispatch from Jakarta warehouse for Ready Stock items",
    summaryLabel: "Instant Courier (GoSend / GrabExpress)",
    baseCost: 55000,
    readyStockOnly: true,
  },
];

const INSTANT_COURIER_ELIGIBLE_PATTERNS: RegExp[] = [
  /\bjakarta(\s+(pusat|utara|barat|selatan|timur))?\b/,
  /\bkepulauan\s+seribu\b/,
  /\bdepok\b/,
  /\btangerang(\s+selatan)?\b/,
  /\bbekasi\b/,
  /\bbogor\b/,
];

/**
 * Checks whether a shipping destination is within SoleCraft's Jakarta / Jabodetabek
 * warehouse instant courier coverage area.
 */
export function isInstantCourierEligible(
  city: string,
  province: string
): boolean {
  const normalizedCity = city.trim().toLowerCase().replace(/\s+/g, " ");
  const normalizedProvince = province.trim().toLowerCase().replace(/\s+/g, " ");

  if (!normalizedCity && !normalizedProvince) return false;

  if (/\bdki\s+jakarta\b/.test(normalizedProvince)) {
    return true;
  }

  return INSTANT_COURIER_ELIGIBLE_PATTERNS.some((pattern) =>
    pattern.test(normalizedCity)
  );
}

export function calculateShippingCost(
  methodId: ShippingMethodId,
  subtotal: number
): number {
  const method =
    SHIPPING_METHODS.find((m) => m.id === methodId) ?? SHIPPING_METHODS[0];
  if (method.freeThreshold && subtotal >= method.freeThreshold) {
    return 0;
  }
  return method.baseCost;
}

export const checkoutItemSchema = z.object({
  variantId: z.string().min(1, "ID varian wajib diisi"),
  quantity: z.number().int().min(1).max(10),
});

export const createOrderSchema = z.object({
  addressId: z.string().min(1, "Silakan pilih alamat pengiriman"),
  shippingMethodId: z.enum(SHIPPING_METHOD_IDS),
  paymentMethod: z.enum(PAYMENT_METHOD_IDS, {
    errorMap: () => ({ message: "Silakan pilih metode pembayaran yang valid" }),
  }),
  voucherCode: z
    .string()
    .trim()
    .max(32)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : null)),
  notes: z
    .string()
    .trim()
    .max(250)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  items: z
    .array(checkoutItemSchema)
    .min(1, "Keranjang belanja Anda kosong"),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
