"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { getServerSession } from "@/server/auth";
import {
  createReturnRequestSchema,
  type CreateReturnRequestInput,
} from "@/shared/schemas/return.schema";

const RETURN_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari sejak pesanan DELIVERED

export async function createReturnRequestAction(
  input: CreateReturnRequestInput
): Promise<{ ok: boolean; returnId?: string; error?: string }> {
  const session = await getServerSession();
  if (!session?.user) {
    return {
      ok: false,
      error: "Silakan masuk terlebih dahulu untuk mengajukan retur.",
    };
  }

  const parsed = createReturnRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data pengajuan tidak valid.",
    };
  }

  const data = parsed.data;

  const order = await db.order.findFirst({
    where: {
      id: data.orderId,
      userId: session.user.id,
    },
    include: {
      returnRequests: {
        where: { status: { in: ["PENDING", "APPROVED"] } },
        select: { id: true },
      },
    },
  });

  if (!order) {
    return { ok: false, error: "Pesanan tidak ditemukan." };
  }

  if (order.status !== "DELIVERED") {
    return {
      ok: false,
      error:
        "Tukar ukuran atau retur hanya dapat diajukan setelah pesanan berstatus Selesai Diterima (DELIVERED).",
    };
  }

  const deliveredAnchor = order.deliveredAt ?? order.updatedAt;
  const elapsedMs = Date.now() - deliveredAnchor.getTime();
  if (elapsedMs > RETURN_WINDOW_MS) {
    return {
      ok: false,
      error:
        "Batas waktu pengajuan tukar ukuran / retur (7 hari sejak pesanan diterima) telah berakhir.",
    };
  }

  if (order.returnRequests.length > 0) {
    return {
      ok: false,
      error:
        "Anda sudah memiliki pengajuan tukar ukuran / retur yang sedang diproses untuk pesanan ini.",
    };
  }

  const created = await db.returnRequest.create({
    data: {
      orderId: order.id,
      userId: session.user.id,
      type: data.type,
      reason: data.reason,
      requestedSizeEu:
        data.type === "SIZE_EXCHANGE" ? data.requestedSizeEu : null,
      evidenceImageUrl: data.evidenceImageUrl,
      status: "PENDING",
    },
  });

  revalidatePath(`/account/orders/${order.orderCode}`);
  revalidatePath("/account/orders");
  revalidatePath("/admin/returns");

  return { ok: true, returnId: created.id };
}
