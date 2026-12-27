import { describe, expect, it } from "vitest";
import {
  evaluateVoucherRules,
  type VoucherRuleInput,
} from "@/shared/utils/voucher-calc";

const NOW = new Date("2026-12-27T10:00:00Z");
const YESTERDAY = new Date("2026-12-26T10:00:00Z");
const TOMORROW = new Date("2026-12-28T10:00:00Z");

function makeVoucher(
  overrides: Partial<VoucherRuleInput> = {}
): VoucherRuleInput {
  return {
    code: "SOLECRAFT10",
    discountType: "PERCENTAGE",
    discountValue: 10,
    minPurchase: 1500000,
    maxDiscount: 350000,
    quota: 100,
    usedCount: 10,
    startsAt: YESTERDAY,
    expiresAt: TOMORROW,
    isActive: true,
    ...overrides,
  };
}

describe("evaluateVoucherRules", () => {
  it("calculates PERCENTAGE discount and caps at maxDiscount", () => {
    const voucher = makeVoucher({
      discountType: "PERCENTAGE",
      discountValue: 10,
      maxDiscount: 350000,
    });

    // 10% of 2,000,000 = 200,000 (under cap)
    expect(evaluateVoucherRules(voucher, 2000000, { now: NOW })).toEqual({
      valid: true,
      discountAmount: 200000,
    });

    // 10% of 5,000,000 = 500,000 -> capped at 350,000
    expect(evaluateVoucherRules(voucher, 5000000, { now: NOW })).toEqual({
      valid: true,
      discountAmount: 350000,
    });
  });

  it("calculates FIXED discount and caps at subtotal", () => {
    const voucher = makeVoucher({
      code: "WELCOME150K",
      discountType: "FIXED",
      discountValue: 150000,
      minPurchase: 100000,
      maxDiscount: null,
    });

    expect(evaluateVoucherRules(voucher, 1200000, { now: NOW })).toEqual({
      valid: true,
      discountAmount: 150000,
    });

    // If fixed discount exceeds subtotal, discount is capped at subtotal
    expect(evaluateVoucherRules(voucher, 120000, { now: NOW })).toEqual({
      valid: true,
      discountAmount: 120000,
    });
  });

  it("rejects when subtotal is below minPurchase", () => {
    const voucher = makeVoucher({ minPurchase: 1500000 });
    const res = evaluateVoucherRules(voucher, 1499000, { now: NOW });
    expect(res.valid).toBe(false);
    if (!res.valid) {
      expect(res.error).toContain("Minimum purchase");
    }
  });

  it("rejects when quota is exhausted, expired, inactive, or already redeemed by user", () => {
    const exhausted = evaluateVoucherRules(
      makeVoucher({ quota: 50, usedCount: 50 }),
      2000000,
      { now: NOW }
    );
    expect(exhausted.valid).toBe(false);

    const expired = evaluateVoucherRules(
      makeVoucher({ expiresAt: YESTERDAY }),
      2000000,
      { now: NOW }
    );
    expect(expired.valid).toBe(false);

    const inactive = evaluateVoucherRules(
      makeVoucher({ isActive: false }),
      2000000,
      { now: NOW }
    );
    expect(inactive.valid).toBe(false);

    const duplicate = evaluateVoucherRules(makeVoucher(), 2000000, {
      now: NOW,
      alreadyRedeemedByUser: true,
    });
    expect(duplicate.valid).toBe(false);
    if (!duplicate.valid) {
      expect(duplicate.error).toContain("already used");
    }
  });
});
