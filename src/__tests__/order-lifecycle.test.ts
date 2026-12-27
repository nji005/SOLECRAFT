import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

const { mockTx, mockDb, mockMidtrans } = vi.hoisted(() => {
  const tx = {
    order: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    productVariant: {
      updateMany: vi.fn(),
    },
    voucher: {
      updateMany: vi.fn(),
    },
    voucherRedemption: {
      deleteMany: vi.fn(),
    },
  };

  const db = {
    $transaction: vi.fn(async (cb: (t: typeof tx) => Promise<unknown>) =>
      cb(tx)
    ),
    order: tx.order,
    address: {
      findFirst: vi.fn(),
    },
  };

  const midtrans = {
    verifyMidtransSignature: vi.fn(() => true),
    isMidtransConfigured: vi.fn(() => true),
    createCoreApiCharge: vi.fn(),
    createSnapTransaction: vi.fn(),
    getMidtransClientKey: vi.fn(() => null),
    getMidtransSnapScriptUrl: vi.fn(() => ""),
    getMidtransTransactionStatus: vi.fn(),
    isMidtransChannelNotActivatedError: vi.fn(() => false),
    cancelOrExpireMidtransTransaction: vi.fn(async () => ({
      ok: true,
      status: "cancel",
    })),
    PAYMENT_EXPIRY_MINUTES: 15,
  };

  return { mockTx: tx, mockDb: db, mockMidtrans: midtrans };
});

vi.mock("@/server/db", () => ({
  db: mockDb,
}));

vi.mock("@/server/midtrans", () => mockMidtrans);

vi.mock("@/server/email", () => ({
  sendOrderCreatedEmail: vi.fn(async () => undefined),
  sendOrderPaidEmail: vi.fn(async () => undefined),
  sendOrderShippedEmail: vi.fn(async () => undefined),
}));

vi.mock("@/server/auth", () => ({
  requireAdminSession: vi.fn(async () => ({
    user: { id: "admin_1", email: "admin@solecraft.id", role: "ADMIN" },
  })),
}));

vi.mock("@/server/cloudinary", () => ({
  deleteCloudinaryImage: vi.fn(async () => undefined),
}));

import {
  createOrderWithCorePayment,
  handleMidtransWebhookNotification,
} from "@/server/services/order.service";
import { updateAdminOrderAction } from "@/app/actions/admin-order.actions";

describe("Order Lifecycle, Midtrans Webhook, Refund Flag & Production Safety", () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalMidtransProd = process.env.MIDTRANS_IS_PRODUCTION;

  beforeEach(() => {
    vi.clearAllMocks();
    mockMidtrans.verifyMidtransSignature.mockReturnValue(true);
    mockMidtrans.isMidtransConfigured.mockReturnValue(true);
  });

  afterEach(() => {
    vi.stubEnv("NODE_ENV", originalNodeEnv ?? "test");
    process.env.MIDTRANS_IS_PRODUCTION = originalMidtransProd;
  });

  it("marks PENDING order PAID on settlement webhook and treats duplicate notifications as idempotent", async () => {
    const baseOrder = {
      id: "ord_1",
      orderCode: "SC-20261227-9001",
      status: "PENDING" as const,
      totalAmount: 2499000,
      voucherCode: null,
      midtransTransactionId: null,
      paymentType: "bca_va",
      notes: null,
      items: [],
      user: { email: "buyer@example.com", name: "Budi" },
    };

    mockTx.order.findUnique.mockResolvedValueOnce(baseOrder);
    mockTx.order.update.mockResolvedValueOnce({ ...baseOrder, status: "PAID" });

    const first = await handleMidtransWebhookNotification({
      order_id: "SC-20261227-9001",
      status_code: "200",
      gross_amount: "2499000.00",
      signature_key: "valid-sig",
      transaction_status: "settlement",
      transaction_id: "mid-tx-1",
      payment_type: "bank_transfer",
    });

    expect(first.status).toBe(200);
    expect(first.message).toBe("Order marked PAID");
    expect(mockTx.order.update).toHaveBeenCalledTimes(1);
    expect(mockTx.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ord_1" },
        data: expect.objectContaining({ status: "PAID" }),
      })
    );

    // Duplicate settlement webhook when order is already PAID
    mockTx.order.findUnique.mockResolvedValueOnce({
      ...baseOrder,
      status: "PAID",
    });

    const duplicate = await handleMidtransWebhookNotification({
      order_id: "SC-20261227-9001",
      status_code: "200",
      gross_amount: "2499000.00",
      signature_key: "valid-sig",
      transaction_status: "settlement",
      transaction_id: "mid-tx-1",
      payment_type: "bank_transfer",
    });

    expect(duplicate.status).toBe(200);
    expect(duplicate.message).toContain("idempotent");
    // Still only 1 update call total (no duplicate write)
    expect(mockTx.order.update).toHaveBeenCalledTimes(1);
  });

  it("marks PENDING order EXPIRED on expire webhook and atomically restores variant stock + voucher quota + redemption", async () => {
    mockTx.order.findUnique.mockResolvedValueOnce({
      id: "ord_2",
      orderCode: "SC-20261227-9002",
      status: "PENDING",
      totalAmount: 2349000,
      voucherCode: "WELCOME150K",
      midtransTransactionId: "mid-tx-2",
      paymentType: "bank_transfer",
      notes: null,
      items: [
        { variantId: "var_a", quantity: 2 },
        { variantId: "var_b", quantity: 1 },
      ],
      user: { email: "buyer@example.com", name: "Budi" },
    });
    mockTx.order.updateMany.mockResolvedValueOnce({ count: 1 });
    mockTx.productVariant.updateMany.mockResolvedValue({ count: 1 });
    mockTx.voucher.updateMany.mockResolvedValueOnce({ count: 1 });
    mockTx.voucherRedemption.deleteMany.mockResolvedValueOnce({ count: 1 });

    const res = await handleMidtransWebhookNotification({
      order_id: "SC-20261227-9002",
      status_code: "200",
      gross_amount: "2349000.00",
      signature_key: "valid-sig",
      transaction_status: "expire",
      transaction_id: "mid-tx-2",
      payment_type: "bank_transfer",
    });

    expect(res.status).toBe(200);
    expect(mockTx.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ord_2", status: "PENDING" },
        data: expect.objectContaining({ status: "EXPIRED" }),
      })
    );
    expect(mockTx.productVariant.updateMany).toHaveBeenCalledWith({
      where: { id: "var_a" },
      data: { stock: { increment: 2 } },
    });
    expect(mockTx.productVariant.updateMany).toHaveBeenCalledWith({
      where: { id: "var_b" },
      data: { stock: { increment: 1 } },
    });
    expect(mockTx.voucher.updateMany).toHaveBeenCalledWith({
      where: { code: "WELCOME150K", usedCount: { gt: 0 } },
      data: { usedCount: { decrement: 1 } },
    });
    expect(mockTx.voucherRedemption.deleteMany).toHaveBeenCalledWith({
      where: { orderId: "ord_2" },
    });
  });

  it("sets needsManualRefund = true and restores stock when admin cancels a PAID order", async () => {
    mockTx.order.findUnique.mockResolvedValueOnce({
      id: "ord_paid_1",
      orderCode: "SC-20261227-9003",
      status: "PAID",
      voucherCode: "SOLECRAFT10",
      midtransTransactionId: "mid-tx-3",
      notes: "Stok dicek",
      courier: "JNE YES",
      trackingNumber: null,
      paidAt: new Date(),
      deliveredAt: null,
      items: [{ variantId: "var_paid", quantity: 1 }],
      user: { email: "buyer@example.com", name: "Budi" },
    });
    mockTx.order.updateMany.mockResolvedValueOnce({ count: 1 });
    mockTx.productVariant.updateMany.mockResolvedValueOnce({ count: 1 });
    mockTx.voucher.updateMany.mockResolvedValueOnce({ count: 1 });
    mockTx.voucherRedemption.deleteMany.mockResolvedValueOnce({ count: 1 });

    const result = await updateAdminOrderAction({
      orderId: "ord_paid_1",
      status: "CANCELLED",
      courier: "JNE YES",
      trackingNumber: null,
      notes: "Stok dicek",
    });

    expect(result.ok).toBe(true);
    expect(mockTx.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "ord_paid_1",
          status: { notIn: ["CANCELLED", "EXPIRED"] },
        },
        data: expect.objectContaining({
          status: "CANCELLED",
          needsManualRefund: true,
          notes: expect.stringContaining("[REFUND]"),
        }),
      })
    );
    expect(mockTx.productVariant.updateMany).toHaveBeenCalledWith({
      where: { id: "var_paid" },
      data: { stock: { increment: 1 } },
    });
  });

  it("rejects checkout in production when MIDTRANS_SERVER_KEY is missing (never creates simulated VA)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    mockMidtrans.isMidtransConfigured.mockReturnValue(false);

    await expect(
      createOrderWithCorePayment({
        userId: "user_1",
        userEmail: "buyer@example.com",
        userName: "Budi",
        input: {
          addressId: "addr_1",
          shippingMethodId: "jne-yes",
          paymentMethod: "bca_va",
          voucherCode: null,
          notes: null,
          items: [{ variantId: "var_1", quantity: 1 }],
        },
      })
    ).rejects.toThrow(/Layanan pembayaran sedang tidak tersedia/i);

    expect(mockDb.$transaction).not.toHaveBeenCalled();
  });
});
