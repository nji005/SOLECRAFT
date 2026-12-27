"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAdminSession } from "@/server/auth";
import {
  adminVoucherSchema,
  type AdminVoucherInput,
} from "@/shared/schemas/admin-ops.schema";

export async function createVoucherAction(
  input: AdminVoucherInput
): Promise<{ ok: boolean; voucherId?: string; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminVoucherSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid voucher data.",
    };
  }

  const data = parsed.data;
  const existing = await db.voucher.findUnique({
    where: { code: data.code },
    select: { id: true },
  });

  if (existing) {
    return { ok: false, error: `Voucher code "${data.code}" already exists.` };
  }

  const created = await db.voucher.create({
    data: {
      code: data.code,
      description: data.description || null,
      discountType: data.discountType,
      discountValue: data.discountValue,
      minPurchase: data.minPurchase,
      maxDiscount:
        data.discountType === "PERCENTAGE" ? (data.maxDiscount ?? null) : null,
      quota: data.quota,
      startsAt: new Date(data.startsAt),
      expiresAt: new Date(data.expiresAt),
      isActive: data.isActive,
    },
  });

  revalidatePath("/admin/vouchers");
  return { ok: true, voucherId: created.id };
}

export async function updateVoucherAction(
  voucherId: string,
  input: AdminVoucherInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminVoucherSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid voucher data.",
    };
  }

  const data = parsed.data;
  const conflict = await db.voucher.findFirst({
    where: {
      id: { not: voucherId },
      code: data.code,
    },
    select: { id: true },
  });

  if (conflict) {
    return { ok: false, error: `Voucher code "${data.code}" already exists.` };
  }

  await db.voucher.update({
    where: { id: voucherId },
    data: {
      code: data.code,
      description: data.description || null,
      discountType: data.discountType,
      discountValue: data.discountValue,
      minPurchase: data.minPurchase,
      maxDiscount:
        data.discountType === "PERCENTAGE" ? (data.maxDiscount ?? null) : null,
      quota: data.quota,
      startsAt: new Date(data.startsAt),
      expiresAt: new Date(data.expiresAt),
      isActive: data.isActive,
    },
  });

  revalidatePath("/admin/vouchers");
  return { ok: true };
}

export async function toggleVoucherActiveAction(
  voucherId: string,
  isActive: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden" };
  }

  await db.voucher.update({
    where: { id: voucherId },
    data: { isActive },
  });

  revalidatePath("/admin/vouchers");
  return { ok: true };
}

export async function deleteVoucherAction(
  voucherId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden" };
  }

  await db.voucher.delete({ where: { id: voucherId } });
  revalidatePath("/admin/vouchers");
  return { ok: true };
}
