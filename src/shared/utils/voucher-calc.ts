import { formatIDR } from "./format-currency";

export interface VoucherRuleInput {
  code: string;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minPurchase: number;
  maxDiscount: number | null;
  quota: number;
  usedCount: number;
  startsAt: Date;
  expiresAt: Date;
  isActive: boolean;
}

export type VoucherCalculationResult =
  | { valid: true; discountAmount: number }
  | { valid: false; error: string };

/**
 * Pure voucher rule evaluation & IDR discount calculation.
 * Used by both server voucher validation and unit tests.
 */
export function evaluateVoucherRules(
  voucher: VoucherRuleInput,
  subtotal: number,
  options?: { now?: Date; alreadyRedeemedByUser?: boolean }
): VoucherCalculationResult {
  const now = options?.now ?? new Date();

  if (!voucher.isActive) {
    return {
      valid: false,
      error: "Voucher code not recognized or no longer active.",
    };
  }

  if (now < voucher.startsAt) {
    return { valid: false, error: "This voucher is not active yet." };
  }

  if (now > voucher.expiresAt) {
    return { valid: false, error: "This voucher has expired." };
  }

  if (options?.alreadyRedeemedByUser) {
    return {
      valid: false,
      error: `You have already used voucher ${voucher.code}.`,
    };
  }

  if (voucher.usedCount >= voucher.quota) {
    return { valid: false, error: "This voucher has reached its usage limit." };
  }

  if (subtotal < voucher.minPurchase) {
    return {
      valid: false,
      error: `Minimum purchase of ${formatIDR(voucher.minPurchase)} is required for ${voucher.code}.`,
    };
  }

  let discountAmount = 0;
  if (voucher.discountType === "PERCENTAGE") {
    discountAmount = Math.floor((subtotal * voucher.discountValue) / 100);
    if (voucher.maxDiscount !== null && discountAmount > voucher.maxDiscount) {
      discountAmount = voucher.maxDiscount;
    }
  } else {
    discountAmount = voucher.discountValue;
  }

  discountAmount = Math.max(0, Math.min(discountAmount, subtotal));

  return { valid: true, discountAmount };
}
