"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAdminSession } from "@/server/auth";
import { deleteCloudinaryImage } from "@/server/cloudinary";
import { sendOrderShippedEmail } from "@/server/email";
import { cancelOrExpireMidtransTransaction } from "@/server/midtrans";
import {
  adminOrderUpdateSchema,
  type AdminOrderUpdateInput,
} from "@/shared/schemas/admin-ops.schema";
import {
  adminLegitCheckSchema,
  type AdminLegitCheckInput,
} from "@/shared/schemas/review.schema";
import {
  canTransitionAdminOrderStatus,
  getAllowedNextOrderStatuses,
  type OrderStatusValue,
} from "@/shared/utils/order-status";

export async function updateAdminOrderAction(
  input: AdminOrderUpdateInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminOrderUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid order update data.",
    };
  }

  const data = parsed.data;
  const willCancelOrExpire =
    data.status === "CANCELLED" || data.status === "EXPIRED";

  const txResult = await db.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id: data.orderId },
      include: {
        items: true,
        user: { select: { email: true, name: true } },
      },
    });

    if (!existing) {
      return { ok: false as const, error: "Order not found." };
    }

    const currentStatus = existing.status as OrderStatusValue;
    const nextStatus = data.status as OrderStatusValue;

    if (!canTransitionAdminOrderStatus(currentStatus, nextStatus)) {
      const allowed = getAllowedNextOrderStatuses(currentStatus);
      const allowedText =
        allowed.length > 0 ? allowed.join(", ") : "none (terminal status)";
      return {
        ok: false as const,
        error: `Invalid status transition from ${currentStatus} to ${nextStatus}. Allowed next statuses: ${allowedText}.`,
      };
    }

    const wasCancelledOrExpired =
      currentStatus === "CANCELLED" || currentStatus === "EXPIRED";

    if (!wasCancelledOrExpired && willCancelOrExpire) {
      const wasPaidOrProcessing =
        currentStatus === "PAID" || currentStatus === "PROCESSING";
      const flagManualRefund =
        wasPaidOrProcessing && nextStatus === "CANCELLED";

      const refundAuditLine =
        "[REFUND] Pesanan berbayar dibatalkan oleh Admin. Proses pengembalian dana manual diperlukan.";
      const baseNotes = (data.notes ?? existing.notes ?? "").trim();
      const nextNotes = flagManualRefund
        ? baseNotes.includes(refundAuditLine)
          ? baseNotes
          : baseNotes
            ? `${baseNotes}\n${refundAuditLine}`
            : refundAuditLine
        : data.notes || null;

      // Atomic conditional guard prevents duplicate stock/voucher restoration under concurrent requests
      const updated = await tx.order.updateMany({
        where: {
          id: data.orderId,
          status: { notIn: ["CANCELLED", "EXPIRED"] },
        },
        data: {
          status: data.status,
          courier: data.courier || null,
          trackingNumber: data.trackingNumber || null,
          notes: nextNotes,
          ...(flagManualRefund ? { needsManualRefund: true } : {}),
        },
      });

      if (updated.count === 0) {
        return {
          ok: false as const,
          error: "Order was already cancelled or expired.",
        };
      }

      for (const item of existing.items) {
        if (item.variantId) {
          await tx.productVariant.updateMany({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      if (existing.voucherCode) {
        await tx.voucher.updateMany({
          where: {
            code: existing.voucherCode,
            usedCount: { gt: 0 },
          },
          data: { usedCount: { decrement: 1 } },
        });
        await tx.voucherRedemption.deleteMany({
          where: { orderId: data.orderId },
        });
      }

      return {
        ok: true as const,
        orderCode: existing.orderCode,
        shouldSyncMidtransCancel:
          currentStatus === "PENDING" &&
          !existing.midtransTransactionId?.startsWith("LOCAL-SIM-"),
      };
    }

    await tx.order.update({
      where: { id: data.orderId },
      data: {
        status: data.status,
        courier: data.courier || null,
        trackingNumber: data.trackingNumber || null,
        notes: data.notes || null,
        paidAt:
          data.status === "PAID" && !existing.paidAt
            ? new Date()
            : existing.paidAt,
        deliveredAt:
          data.status === "DELIVERED"
            ? existing.deliveredAt ?? new Date()
            : existing.deliveredAt,
      },
    });

    return {
      ok: true as const,
      orderCode: existing.orderCode,
      shippedNotify:
        currentStatus !== "SHIPPED" && nextStatus === "SHIPPED"
          ? {
              to: existing.user.email,
              customerName: existing.user.name,
              orderCode: existing.orderCode,
              courier: data.courier || existing.courier,
              trackingNumber: data.trackingNumber || existing.trackingNumber,
            }
          : null,
    };
  });

  if (!txResult.ok) {
    return { ok: false, error: txResult.error };
  }

  if (
    "shouldSyncMidtransCancel" in txResult &&
    txResult.shouldSyncMidtransCancel
  ) {
    await cancelOrExpireMidtransTransaction(txResult.orderCode);
  }

  if ("shippedNotify" in txResult && txResult.shippedNotify) {
    void sendOrderShippedEmail(txResult.shippedNotify);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${data.orderId}`);
  revalidatePath("/account/orders");
  revalidatePath(`/account/orders/${txResult.orderCode}`);

  return { ok: true };
}

export async function resolveManualRefundAction(
  orderId: string
): Promise<{ ok: boolean; error?: string }> {
  let adminEmail = "admin";
  try {
    const session = await requireAdminSession();
    adminEmail = session.user.email;
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const cleanOrderId = orderId.trim();
  if (!cleanOrderId) {
    return { ok: false, error: "ID pesanan tidak valid." };
  }

  const order = await db.order.findUnique({
    where: { id: cleanOrderId },
    select: { id: true, orderCode: true, needsManualRefund: true, notes: true },
  });

  if (!order) {
    return { ok: false, error: "Pesanan tidak ditemukan." };
  }

  if (!order.needsManualRefund) {
    return { ok: true };
  }

  const timestampWib =
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    }).format(new Date()) + " WIB";

  const resolvedLine = `[REFUND SELESAI] Pengembalian dana manual ditandai selesai oleh Admin (${adminEmail}) pada ${timestampWib}.`;
  const existingNotes = (order.notes ?? "").trim();
  const nextNotes = existingNotes
    ? `${existingNotes}\n${resolvedLine}`
    : resolvedLine;

  await db.order.update({
    where: { id: order.id },
    data: {
      needsManualRefund: false,
      notes: nextNotes,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${order.id}`);

  return { ok: true };
}

export async function updateOrderLegitCheckAction(
  input: AdminLegitCheckInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminLegitCheckSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data bukti Legit Check tidak valid.",
    };
  }

  const data = parsed.data;
  const order = await db.order.findUnique({
    where: { id: data.orderId },
    select: { id: true, orderCode: true },
  });

  if (!order) {
    return { ok: false, error: "Pesanan tidak ditemukan." };
  }

  await db.order.update({
    where: { id: order.id },
    data: {
      legitCheckNotes: data.legitCheckNotes,
      legitCheckPhotosJson: data.photos as unknown as object,
    },
  });

  for (const publicId of data.removedPublicIds) {
    await deleteCloudinaryImage(publicId);
  }

  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/account/orders/${order.orderCode}`);

  return { ok: true };
}
