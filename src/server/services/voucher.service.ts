import "server-only";
import type { Prisma, Voucher } from "@prisma/client";
import { db } from "@/server/db";
import { evaluateVoucherRules } from "@/shared/utils/voucher-calc";

type DbLike = Prisma.TransactionClient | typeof db;

export type VoucherValidationResult =
  | {
      valid: true;
      voucher: Voucher;
      discountAmount: number;
    }
  | {
      valid: false;
      error: string;
    };

export async function validateAndCalculateVoucher(
  rawCode: string,
  subtotal: number,
  client: DbLike = db,
  userId?: string
): Promise<VoucherValidationResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, error: "Please enter a voucher code." };
  }

  const voucher = await client.voucher.findUnique({
    where: { code },
  });

  if (!voucher) {
    return {
      valid: false,
      error: "Voucher code not recognized or no longer active.",
    };
  }

  let alreadyRedeemedByUser = false;
  if (userId) {
    const existingRedemption = await client.voucherRedemption.findUnique({
      where: {
        voucherId_userId: {
          voucherId: voucher.id,
          userId,
        },
      },
      select: { id: true },
    });
    alreadyRedeemedByUser = Boolean(existingRedemption);
  }

  const evaluated = evaluateVoucherRules(voucher, subtotal, {
    alreadyRedeemedByUser,
  });

  if (!evaluated.valid) {
    return evaluated;
  }

  return {
    valid: true,
    voucher,
    discountAmount: evaluated.discountAmount,
  };
}
