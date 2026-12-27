"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAdminSession } from "@/server/auth";
import {
  adminUpdateReturnSchema,
  type AdminUpdateReturnInput,
} from "@/shared/schemas/return.schema";

export async function updateAdminReturnAction(
  input: AdminUpdateReturnInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Akses ditolak: khusus Admin." };
  }

  const parsed = adminUpdateReturnSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data pembaruan tidak valid.",
    };
  }

  const existing = await db.returnRequest.findUnique({
    where: { id: parsed.data.returnRequestId },
    include: { order: { select: { orderCode: true } } },
  });

  if (!existing) {
    return { ok: false, error: "Pengajuan retur tidak ditemukan." };
  }

  await db.returnRequest.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.status,
      adminNote: parsed.data.adminNote,
    },
  });

  revalidatePath("/admin/returns");
  revalidatePath(`/account/orders/${existing.order.orderCode}`);
  revalidatePath("/account/orders");

  return { ok: true };
}
