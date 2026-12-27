import "server-only";
import crypto from "crypto";
import type { OrderStatus } from "@prisma/client";
import { db } from "@/server/db";
import {
  sendOrderCreatedEmail,
  sendOrderPaidEmail,
} from "@/server/email";
import {
  cancelOrExpireMidtransTransaction,
  createCoreApiCharge,
  createSnapTransaction,
  getMidtransClientKey,
  getMidtransSnapScriptUrl,
  getMidtransTransactionStatus,
  isMidtransChannelNotActivatedError,
  isMidtransConfigured,
  PAYMENT_EXPIRY_MINUTES,
  verifyMidtransSignature,
} from "@/server/midtrans";
import { validateAndCalculateVoucher } from "@/server/services/voucher.service";
import { quoteShippingRates } from "@/server/services/shipping.service";
import {
  getPaymentMethodById,
  isInstantCourierEligible,
  SHIPPING_METHODS,
  type CreateOrderInput,
  type PaymentMethodId,
} from "@/shared/schemas/checkout.schema";
import type { SerializedPaymentOrder } from "@/shared/types/payment";

export interface ShippingAddressSnapshot {
  label: string;
  recipientName: string;
  phone: string;
  streetAddress: string;
  city: string;
  province: string;
  postalCode: string;
  notes?: string | null;
}

function generateOrderCode(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const suffix = crypto.randomInt(1000, 9999);
  return `SC-${yyyy}${mm}${dd}-${suffix}`;
}

export interface CreateOrderResult {
  orderId: string;
  orderCode: string;
  totalAmount: number;
  paymentMethod: PaymentMethodId;
  paymentBank: string;
  paymentExpiresAt: string;
  midtransConfigured: boolean;
}

function buildLocalSimulationPaymentFields(
  paymentMethod: PaymentMethodId,
  orderCode: string
): {
  midtransTransactionId: string;
  paymentType: string;
  vaNumber: string | null;
  billerCode: string | null;
  billKey: string | null;
  qrCodeUrl: string | null;
  deeplinkUrl: string | null;
} {
  const digits = orderCode.replace(/\D/g, "").slice(-10).padStart(10, "0");
  const txId = `LOCAL-SIM-${orderCode}`;

  switch (paymentMethod) {
    case "bca_va":
      return {
        midtransTransactionId: txId,
        paymentType: "bank_transfer",
        vaNumber: `10188${digits}`,
        billerCode: null,
        billKey: null,
        qrCodeUrl: null,
        deeplinkUrl: null,
      };
    case "bni_va":
      return {
        midtransTransactionId: txId,
        paymentType: "bank_transfer",
        vaNumber: `98808${digits}`,
        billerCode: null,
        billKey: null,
        qrCodeUrl: null,
        deeplinkUrl: null,
      };
    case "bri_va":
      return {
        midtransTransactionId: txId,
        paymentType: "bank_transfer",
        vaNumber: `26215${digits}`,
        billerCode: null,
        billKey: null,
        qrCodeUrl: null,
        deeplinkUrl: null,
      };
    case "permata_va":
      return {
        midtransTransactionId: txId,
        paymentType: "permata",
        vaNumber: `85620${digits}`,
        billerCode: null,
        billKey: null,
        qrCodeUrl: null,
        deeplinkUrl: null,
      };
    case "mandiri_bill":
      return {
        midtransTransactionId: txId,
        paymentType: "echannel",
        vaNumber: null,
        billerCode: "70012",
        billKey: `99${digits}`,
        qrCodeUrl: null,
        deeplinkUrl: null,
      };
    case "qris":
      return {
        midtransTransactionId: txId,
        paymentType: "qris",
        vaNumber: null,
        billerCode: null,
        billKey: null,
        qrCodeUrl: null,
        deeplinkUrl: null,
      };
    case "gopay":
      return {
        midtransTransactionId: txId,
        paymentType: "gopay",
        vaNumber: null,
        billerCode: null,
        billKey: null,
        qrCodeUrl: null,
        deeplinkUrl: null,
      };
  }
}

export async function createOrderWithCorePayment(params: {
  userId: string;
  userEmail: string;
  userName: string;
  input: CreateOrderInput;
}): Promise<CreateOrderResult> {
  const { userId, userEmail, userName, input } = params;

  const paymentMethodMeta = getPaymentMethodById(input.paymentMethod);
  if (!paymentMethodMeta) {
    throw new Error("Metode pembayaran tidak valid.");
  }

  // Strictly block fake/simulated payments in production or when local simulation is disabled
  const configured = isMidtransConfigured();
  const isProductionRuntime =
    process.env.NODE_ENV === "production" ||
    process.env.MIDTRANS_IS_PRODUCTION === "true";
  const allowLocalSimulation =
    !isProductionRuntime &&
    process.env.ALLOW_LOCAL_PAYMENT_SIMULATION !== "false";

  if (!configured && !allowLocalSimulation) {
    throw new Error(
      "Layanan pembayaran sedang tidak tersedia. Silakan coba beberapa saat lagi."
    );
  }

  // Deduplicate incoming cart items by variantId
  const quantityByVariant = new Map<string, number>();
  for (const item of input.items) {
    const prev = quantityByVariant.get(item.variantId) ?? 0;
    quantityByVariant.set(item.variantId, prev + item.quantity);
  }
  const normalizedItems = Array.from(quantityByVariant.entries()).map(
    ([variantId, quantity]) => ({ variantId, quantity })
  );

  // Verify shipping address belongs to user
  const address = await db.address.findFirst({
    where: { id: input.addressId, userId },
  });

  if (!address) {
    throw new Error("Alamat pengiriman yang dipilih tidak ditemukan.");
  }

  const shippingMethod =
    SHIPPING_METHODS.find((m) => m.id === input.shippingMethodId) ??
    SHIPPING_METHODS[0];

  if (
    shippingMethod.id === "instant" &&
    !isInstantCourierEligible(address.city, address.province)
  ) {
    throw new Error(
      "Kurir Instan (GoSend / GrabExpress) hanya tersedia untuk alamat wilayah Jakarta & Jabodetabek. Silakan pilih JNE YES atau SiCepat REG."
    );
  }

  const orderCode = generateOrderCode();
  const initialExpiresAt = new Date(
    Date.now() + PAYMENT_EXPIRY_MINUTES * 60 * 1000
  );

  const addressSnapshot: ShippingAddressSnapshot = {
    label: address.label,
    recipientName: address.recipientName,
    phone: address.phone,
    streetAddress: address.streetAddress,
    city: address.city,
    province: address.province,
    postalCode: address.postalCode,
    notes: input.notes ?? address.notes ?? null,
  };

  // Atomic transaction: verify & decrement stock, compute server prices, apply voucher, create PENDING order
  const createdOrder = await db.$transaction(async (tx) => {
    const variantIds = normalizedItems.map((i) => i.variantId);
    const variants = await tx.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: {
        product: {
          include: {
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 1,
            },
          },
        },
      },
    });

    const variantMap = new Map(variants.map((v) => [v.id, v]));

    let subtotal = 0;
    const orderItemsData: Array<{
      variantId: string;
      productName: string;
      sku: string;
      sizeEu: string;
      availabilityType: "READY_STOCK" | "PRE_ORDER";
      unitPrice: number;
      quantity: number;
      imageUrl: string | null;
    }> = [];

    for (const reqItem of normalizedItems) {
      const variant = variantMap.get(reqItem.variantId);
      if (!variant || !variant.product.isActive) {
        throw new Error(
          "Salah satu sepatu di keranjang Anda sudah tidak tersedia."
        );
      }

      if (
        shippingMethod.readyStockOnly &&
        variant.availabilityType !== "READY_STOCK"
      ) {
        throw new Error(
          "Kurir Instan hanya tersedia jika semua item berstatus Ready Stock."
        );
      }

      // Atomic conditional stock decrement to prevent overselling
      const deducted = await tx.productVariant.updateMany({
        where: {
          id: variant.id,
          stock: { gte: reqItem.quantity },
        },
        data: {
          stock: { decrement: reqItem.quantity },
        },
      });

      if (deducted.count !== 1) {
        throw new Error(
          `Stok tidak mencukupi untuk ${variant.product.name} (EU ${variant.sizeEu}). Silakan perbarui keranjang Anda.`
        );
      }

      subtotal += variant.price * reqItem.quantity;

      orderItemsData.push({
        variantId: variant.id,
        productName: variant.product.name,
        sku: variant.product.sku,
        sizeEu: variant.sizeEu,
        availabilityType: variant.availabilityType,
        unitPrice: variant.price,
        quantity: reqItem.quantity,
        imageUrl: variant.product.images[0]?.url ?? null,
      });
    }

    // Validate & atomically claim voucher if provided
    let discountAmount = 0;
    let appliedVoucherCode: string | null = null;
    let appliedVoucherId: string | null = null;

    if (input.voucherCode) {
      const voucherCheck = await validateAndCalculateVoucher(
        input.voucherCode,
        subtotal,
        tx,
        userId
      );
      if (!voucherCheck.valid) {
        throw new Error(voucherCheck.error);
      }

      const claimed = await tx.voucher.updateMany({
        where: {
          id: voucherCheck.voucher.id,
          usedCount: { lt: voucherCheck.voucher.quota },
        },
        data: {
          usedCount: { increment: 1 },
        },
      });

      if (claimed.count !== 1) {
        throw new Error("Kuota voucher baru saja habis.");
      }

      discountAmount = voucherCheck.discountAmount;
      appliedVoucherCode = voucherCheck.voucher.code;
      appliedVoucherId = voucherCheck.voucher.id;
    }

    const totalPairs = orderItemsData.reduce((sum, i) => sum + i.quantity, 0);
    const hasPreOrderItems = orderItemsData.some(
      (i) => i.availabilityType === "PRE_ORDER"
    );
    const shippingQuote = await quoteShippingRates({
      city: address.city,
      province: address.province,
      postalCode: address.postalCode,
      totalPairs,
      subtotal,
      hasPreOrderItems,
    });
    const matchedMethod = shippingQuote.methods.find(
      (m) => m.id === shippingMethod.id
    );
    if (!matchedMethod || !matchedMethod.available) {
      throw new Error(
        matchedMethod?.unavailableReason ??
          "Metode pengiriman yang dipilih tidak tersedia untuk alamat atau item Anda."
      );
    }
    const shippingCost = matchedMethod.cost;
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);

    const order = await tx.order.create({
      data: {
        orderCode,
        userId,
        status: "PENDING",
        subtotal,
        discountAmount,
        shippingCost,
        totalAmount,
        voucherCode: appliedVoucherCode,
        shippingAddressJson: addressSnapshot as unknown as object,
        courier: shippingMethod.courier,
        notes: input.notes ?? null,
        paymentMethod: paymentMethodMeta.id,
        paymentBank: paymentMethodMeta.bankLabel,
        paymentExpiresAt: initialExpiresAt,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
      },
    });

    if (appliedVoucherId) {
      await tx.voucherRedemption.create({
        data: {
          voucherId: appliedVoucherId,
          userId,
          orderId: order.id,
        },
      });
    }

    return order;
  });

  // Charge via Midtrans Core API (or store marked local simulation instructions ONLY in local dev)
  let finalExpiresAt = initialExpiresAt;

  if (configured && createdOrder.totalAmount > 0) {
    try {
      const charge = await createCoreApiCharge({
        orderCode: createdOrder.orderCode,
        grossAmount: createdOrder.totalAmount,
        paymentMethod: input.paymentMethod,
        customer: {
          firstName: address.recipientName || userName,
          email: userEmail,
          phone: address.phone,
        },
        items: createdOrder.items.map((item) => ({
          id: item.variantId ?? item.sku,
          price: item.unitPrice,
          quantity: item.quantity,
          name: `${item.productName} (EU ${item.sizeEu})`,
        })),
        shippingCost: createdOrder.shippingCost,
        discountAmount: createdOrder.discountAmount,
        voucherCode: createdOrder.voucherCode,
      });

      finalExpiresAt = charge.expiresAt;

      await db.order.update({
        where: { id: createdOrder.id },
        data: {
          midtransTransactionId: charge.transactionId,
          paymentType: charge.paymentType,
          paymentMethod: paymentMethodMeta.id,
          paymentBank: paymentMethodMeta.bankLabel,
          vaNumber: charge.vaNumber,
          billerCode: charge.billerCode,
          billKey: charge.billKey,
          qrCodeUrl: charge.qrCodeUrl,
          deeplinkUrl: charge.deeplinkUrl,
          paymentExpiresAt: charge.expiresAt,
        },
      });
    } catch (error) {
      // If Core API returns HTTP 402 (merchant account only has Snap enabled, not Core API),
      // automatically fall back to Snap locked strictly to the chosen channel for inline embed on /payment/[orderCode].
      if (isMidtransChannelNotActivatedError(error)) {
        try {
          const snap = await createSnapTransaction({
            orderCode: createdOrder.orderCode,
            grossAmount: createdOrder.totalAmount,
            paymentMethod: input.paymentMethod,
            customer: {
              firstName: address.recipientName || userName,
              email: userEmail,
              phone: address.phone,
            },
            items: createdOrder.items.map((item) => ({
              id: item.variantId ?? item.sku,
              price: item.unitPrice,
              quantity: item.quantity,
              name: `${item.productName} (EU ${item.sizeEu})`,
            })),
            shippingCost: createdOrder.shippingCost,
            discountAmount: createdOrder.discountAmount,
            voucherCode: createdOrder.voucherCode,
          });

          await db.order.update({
            where: { id: createdOrder.id },
            data: {
              midtransSnapToken: snap.token,
              deeplinkUrl: snap.redirectUrl,
              paymentType: input.paymentMethod,
              paymentMethod: paymentMethodMeta.id,
              paymentBank: paymentMethodMeta.bankLabel,
              paymentExpiresAt: initialExpiresAt,
            },
          });
        } catch (snapError) {
          await restoreOrderStockAndCancel(createdOrder.id, "CANCELLED");
          console.error(
            "[createOrderWithCorePayment] Midtrans Snap fallback error:",
            snapError
          );
          throw new Error(
            "Gagal menginisialisasi pembayaran Midtrans untuk metode ini. Silakan coba lagi atau pilih metode pembayaran lain."
          );
        }
      } else {
        // Non-402 failure: cancel order & restore stock + voucher immediately
        await restoreOrderStockAndCancel(createdOrder.id, "CANCELLED");
        console.error(
          "[createOrderWithCorePayment] Midtrans Core API error:",
          error
        );
        throw new Error(
          "Gagal menginisialisasi pembayaran Midtrans untuk metode ini. Silakan coba lagi atau pilih metode pembayaran lain."
        );
      }
    }
  } else if (!configured && allowLocalSimulation && createdOrder.totalAmount > 0) {
    const sim = buildLocalSimulationPaymentFields(
      input.paymentMethod,
      createdOrder.orderCode
    );
    await db.order.update({
      where: { id: createdOrder.id },
      data: {
        ...sim,
        paymentMethod: paymentMethodMeta.id,
        paymentBank: paymentMethodMeta.bankLabel,
        paymentExpiresAt: initialExpiresAt,
      },
    });
  }

  // Send fail-safe order confirmation email (PENDING)
  void sendOrderCreatedEmail({
    to: userEmail,
    customerName: address.recipientName || userName,
    orderCode: createdOrder.orderCode,
    totalAmount: createdOrder.totalAmount,
    items: createdOrder.items.map((item) => ({
      productName: item.productName,
      sizeEu: item.sizeEu,
      quantity: item.quantity,
    })),
  });

  return {
    orderId: createdOrder.id,
    orderCode: createdOrder.orderCode,
    totalAmount: createdOrder.totalAmount,
    paymentMethod: paymentMethodMeta.id,
    paymentBank: paymentMethodMeta.bankLabel,
    paymentExpiresAt: finalExpiresAt.toISOString(),
    midtransConfigured: configured,
  };
}

async function restoreOrderStockAndCancel(
  orderId: string,
  targetStatus: "CANCELLED" | "EXPIRED"
) {
  const cancelledOrder = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order || order.status !== "PENDING") return null;

    await tx.order.update({
      where: { id: order.id },
      data: { status: targetStatus },
    });

    for (const item of order.items) {
      if (item.variantId) {
        await tx.productVariant.updateMany({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    if (order.voucherCode) {
      await tx.voucher.updateMany({
        where: { code: order.voucherCode, usedCount: { gt: 0 } },
        data: { usedCount: { decrement: 1 } },
      });
      await tx.voucherRedemption.deleteMany({
        where: { orderId: order.id },
      });
    }

    return {
      orderCode: order.orderCode,
      isLocalSim: Boolean(order.midtransTransactionId?.startsWith("LOCAL-SIM-")),
    };
  });

  if (cancelledOrder && !cancelledOrder.isLocalSim) {
    await cancelOrExpireMidtransTransaction(cancelledOrder.orderCode);
  }
}

export interface MidtransWebhookPayload {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  fraud_status?: string;
  transaction_id?: string;
  payment_type?: string;
}

export async function handleMidtransWebhookNotification(
  payload: MidtransWebhookPayload
): Promise<{ status: number; message: string }> {
  const validSignature = verifyMidtransSignature({
    orderId: payload.order_id,
    statusCode: payload.status_code,
    grossAmount: payload.gross_amount,
    signatureKey: payload.signature_key,
  });

  if (!validSignature) {
    return { status: 401, message: "Invalid Midtrans signature_key" };
  }

  const txStatus = payload.transaction_status;
  const fraudStatus = payload.fraud_status;

  const isSettledPayment =
    txStatus === "settlement" ||
    (txStatus === "capture" && fraudStatus !== "challenge");

  let nextStatus: OrderStatus | null = null;
  if (isSettledPayment) {
    nextStatus = "PAID";
  } else if (txStatus === "expire") {
    nextStatus = "EXPIRED";
  } else if (txStatus === "cancel") {
    nextStatus = "CANCELLED";
  } else if (txStatus === "pending" || txStatus === "deny") {
    // On Midtrans Snap, `deny` still allows the buyer to pick another payment channel before `expire`.
    nextStatus = "PENDING";
  }

  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { orderCode: payload.order_id },
      include: {
        items: true,
        user: { select: { email: true, name: true } },
      },
    });

    if (!order) {
      return { status: 404, message: "Order not found" };
    }

    // Verify gross amount matches stored order total
    const receivedGross = Math.round(Number(payload.gross_amount));
    if (Number.isFinite(receivedGross) && receivedGross !== order.totalAmount) {
      return { status: 400, message: "Gross amount mismatch" };
    }

    // Handle late settled payment arriving after order was already CANCELLED or EXPIRED
    if (
      isSettledPayment &&
      (order.status === "CANCELLED" || order.status === "EXPIRED")
    ) {
      const alertLine = `[ALERT] Late Midtrans payment received after order was ${order.status}. Manual refund required.`;
      const existingNotes = order.notes ?? "";
      const nextNotes = existingNotes.includes(alertLine)
        ? existingNotes
        : existingNotes
          ? `${existingNotes}\n${alertLine}`
          : alertLine;

      await tx.order.update({
        where: { id: order.id },
        data: {
          needsManualRefund: true,
          midtransTransactionId:
            payload.transaction_id ?? order.midtransTransactionId,
          paymentType: payload.payment_type ?? order.paymentType,
          notes: nextNotes,
        },
      });

      return {
        status: 200,
        message: "Late payment flagged for manual refund",
      };
    }

    // Idempotency: ignore already-finalized orders
    if (
      order.status === "PAID" ||
      order.status === "PROCESSING" ||
      order.status === "SHIPPED" ||
      order.status === "DELIVERED" ||
      order.status === "CANCELLED" ||
      order.status === "EXPIRED"
    ) {
      return { status: 200, message: "Already processed (idempotent)" };
    }

    if (nextStatus === "PAID") {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          midtransTransactionId:
            payload.transaction_id ?? order.midtransTransactionId,
          paymentType: payload.payment_type ?? order.paymentType,
        },
      });
      return {
        status: 200,
        message: "Order marked PAID",
        paidNotify: {
          to: order.user.email,
          customerName: order.user.name,
          orderCode: order.orderCode,
          totalAmount: order.totalAmount,
          paymentType: payload.payment_type ?? order.paymentType,
        },
      };
    }

    if (nextStatus === "EXPIRED" || nextStatus === "CANCELLED") {
      // Atomic conditional transition from PENDING so stock is restored at most once
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: {
          status: nextStatus,
          midtransTransactionId:
            payload.transaction_id ?? order.midtransTransactionId,
          paymentType: payload.payment_type ?? order.paymentType,
        },
      });

      if (updated.count === 1) {
        for (const item of order.items) {
          if (item.variantId) {
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }

        if (order.voucherCode) {
          await tx.voucher.updateMany({
            where: { code: order.voucherCode, usedCount: { gt: 0 } },
            data: { usedCount: { decrement: 1 } },
          });
          await tx.voucherRedemption.deleteMany({
            where: { orderId: order.id },
          });
        }
      }

      return { status: 200, message: `Order marked ${nextStatus} and stock restored` };
    }

    // Pending or denied attempt: keep status PENDING and record metadata
    await tx.order.update({
      where: { id: order.id },
      data: {
        midtransTransactionId:
          payload.transaction_id ?? order.midtransTransactionId,
        paymentType: payload.payment_type ?? order.paymentType,
      },
    });

    return {
      status: 200,
      message:
        txStatus === "deny"
          ? "Payment attempt denied; order kept PENDING for retry"
          : "Pending status recorded",
    };
  });

  if ("paidNotify" in result && result.paidNotify) {
    void sendOrderPaidEmail(result.paidNotify);
  }

  return { status: result.status, message: result.message };
}

export interface ExpireStaleOrdersSummary {
  checkedCount: number;
  expiredCount: number;
  paidSyncedCount: number;
  skippedCount: number;
}

async function expirePendingOrderAtomically(
  orderId: string,
  meta?: { transactionId?: string; paymentType?: string }
): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order || order.status !== "PENDING") {
      return false;
    }

    const updated = await tx.order.updateMany({
      where: { id: order.id, status: "PENDING" },
      data: {
        status: "EXPIRED",
        midtransTransactionId:
          meta?.transactionId ?? order.midtransTransactionId,
        paymentType: meta?.paymentType ?? order.paymentType,
      },
    });

    if (updated.count !== 1) {
      return false;
    }

    for (const item of order.items) {
      if (item.variantId) {
        await tx.productVariant.updateMany({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    if (order.voucherCode) {
      await tx.voucher.updateMany({
        where: { code: order.voucherCode, usedCount: { gt: 0 } },
        data: { usedCount: { decrement: 1 } },
      });
      await tx.voucherRedemption.deleteMany({
        where: { orderId: order.id },
      });
    }

    return true;
  });
}

/**
 * Reconciles a single PENDING order row against Midtrans Status API + local paymentExpiresAt.
 * Returns "PAID" | "EXPIRED" | "PENDING".
 */
async function reconcilePendingOrderRow(order: {
  id: string;
  orderCode: string;
  totalAmount: number;
  midtransTransactionId: string | null;
  paymentType: string | null;
  paymentExpiresAt: Date | null;
  createdAt: Date;
  user: { email: string; name: string };
}): Promise<"PAID" | "EXPIRED" | "PENDING"> {
  const effectiveExpiresAt =
    order.paymentExpiresAt ??
    new Date(order.createdAt.getTime() + PAYMENT_EXPIRY_MINUTES * 60 * 1000);
  const isPastExpiry = Date.now() >= effectiveExpiresAt.getTime();
  const isLocalSim = Boolean(
    order.midtransTransactionId?.startsWith("LOCAL-SIM-")
  );
  const midtransReady = isMidtransConfigured() && !isLocalSim;

  if (!midtransReady) {
    if (isPastExpiry) {
      const didExpire = await expirePendingOrderAtomically(order.id);
      return didExpire ? "EXPIRED" : "PENDING";
    }
    return "PENDING";
  }

  try {
    const status = await getMidtransTransactionStatus(order.orderCode);
    const txStatus = status.transactionStatus;

    if (
      txStatus === "settlement" ||
      (txStatus === "capture" && status.fraudStatus !== "challenge")
    ) {
      const synced = await db.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: {
          status: "PAID",
          paidAt: new Date(),
          midtransTransactionId:
            status.transactionId ?? order.midtransTransactionId,
          paymentType: status.paymentType ?? order.paymentType,
        },
      });
      if (synced.count === 1) {
        void sendOrderPaidEmail({
          to: order.user.email,
          customerName: order.user.name,
          orderCode: order.orderCode,
          totalAmount: order.totalAmount,
          paymentType: status.paymentType ?? order.paymentType,
        });
      }
      return "PAID";
    }

    if (txStatus === "expire" || txStatus === "cancel") {
      const didExpire = await expirePendingOrderAtomically(order.id, {
        transactionId: status.transactionId,
        paymentType: status.paymentType,
      });
      return didExpire ? "EXPIRED" : "PENDING";
    }

    if (
      isPastExpiry &&
      (txStatus === "NOT_FOUND" || txStatus === "pending" || txStatus === "deny")
    ) {
      const didExpire = await expirePendingOrderAtomically(order.id, {
        transactionId: status.transactionId,
        paymentType: status.paymentType,
      });
      if (didExpire && (txStatus === "pending" || txStatus === "deny")) {
        await cancelOrExpireMidtransTransaction(order.orderCode);
      }
      return didExpire ? "EXPIRED" : "PENDING";
    }

    return "PENDING";
  } catch (error) {
    console.error(
      `[reconcilePendingOrderRow] Failed checking ${order.orderCode}:`,
      error
    );
    return "PENDING";
  }
}

/**
 * Reconciles a specific user's order payment status (used on /payment/[orderCode],
 * /account/orders/[orderCode], and manual/polling status checks).
 */
export async function reconcileSingleOrderPayment(
  userId: string,
  orderCode: string
): Promise<SerializedPaymentOrder | null> {
  const existing = await db.order.findFirst({
    where: { userId, orderCode },
    include: {
      items: { orderBy: { createdAt: "asc" } },
      user: { select: { email: true, name: true } },
    },
  });

  if (!existing) {
    return null;
  }

  if (existing.status === "PENDING") {
    await reconcilePendingOrderRow(existing);
  }

  const fresh = await db.order.findFirst({
    where: { id: existing.id, userId },
    include: {
      items: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!fresh) {
    return null;
  }

  const effectiveExpiresAt =
    fresh.paymentExpiresAt ??
    new Date(fresh.createdAt.getTime() + PAYMENT_EXPIRY_MINUTES * 60 * 1000);

  return {
    id: fresh.id,
    orderCode: fresh.orderCode,
    status: fresh.status,
    subtotal: fresh.subtotal,
    discountAmount: fresh.discountAmount,
    shippingCost: fresh.shippingCost,
    totalAmount: fresh.totalAmount,
    voucherCode: fresh.voucherCode,
    courier: fresh.courier,
    paymentMethod: fresh.paymentMethod,
    paymentBank: fresh.paymentBank,
    paymentType: fresh.paymentType,
    vaNumber: fresh.vaNumber,
    billerCode: fresh.billerCode,
    billKey: fresh.billKey,
    qrCodeUrl: fresh.qrCodeUrl,
    deeplinkUrl: fresh.deeplinkUrl,
    snapToken: fresh.midtransSnapToken,
    snapClientKey: fresh.midtransSnapToken ? getMidtransClientKey() : null,
    snapScriptUrl: fresh.midtransSnapToken ? getMidtransSnapScriptUrl() : null,
    paymentExpiresAt: effectiveExpiresAt.toISOString(),
    paidAt: fresh.paidAt ? fresh.paidAt.toISOString() : null,
    createdAt: fresh.createdAt.toISOString(),
    isLocalSimulation: Boolean(
      fresh.midtransTransactionId?.startsWith("LOCAL-SIM-")
    ),
    items: fresh.items.map((item) => ({
      id: item.id,
      productName: item.productName,
      sku: item.sku,
      sizeEu: item.sizeEu,
      availabilityType: item.availabilityType,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      imageUrl: item.imageUrl,
    })),
  };
}

/**
 * Lazily reconciles PENDING orders for a user when visiting /account/orders:
 * - Syncs recently settled Midtrans payments to PAID immediately (even before expiry / webhook)
 * - Transitions overdue unpaid orders to EXPIRED and restores stock + vouchers atomically.
 */
export async function reconcileUserPendingOrders(userId: string): Promise<{
  expiredCount: number;
  paidSyncedCount: number;
}> {
  const pendingOrders = await db.order.findMany({
    where: {
      userId,
      status: "PENDING",
    },
    select: {
      id: true,
      orderCode: true,
      totalAmount: true,
      midtransTransactionId: true,
      paymentType: true,
      paymentExpiresAt: true,
      createdAt: true,
      user: { select: { email: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 15,
  });

  const outcomes = await Promise.all(
    pendingOrders.map((order) => reconcilePendingOrderRow(order))
  );

  let expiredCount = 0;
  let paidSyncedCount = 0;

  for (const outcome of outcomes) {
    if (outcome === "EXPIRED") expiredCount += 1;
    else if (outcome === "PAID") paidSyncedCount += 1;
  }

  return { expiredCount, paidSyncedCount };
}

/**
 * Reconciles stale PENDING orders whose paymentExpiresAt has passed (or older than `cutoffMinutes`
 * for legacy orders with null paymentExpiresAt). Syncs settled Midtrans payments to PAID and expires
 * unpaid orders while atomically restoring variant stock and voucher quota.
 */
export async function expireStalePendingOrders(
  cutoffMinutes = PAYMENT_EXPIRY_MINUTES
): Promise<ExpireStaleOrdersSummary> {
  const now = new Date();
  const cutoffDate = new Date(now.getTime() - cutoffMinutes * 60 * 1000);

  const staleOrders = await db.order.findMany({
    where: {
      status: "PENDING",
      OR: [
        { paymentExpiresAt: { lte: now } },
        { paymentExpiresAt: null, createdAt: { lt: cutoffDate } },
      ],
    },
    select: {
      id: true,
      orderCode: true,
      totalAmount: true,
      midtransTransactionId: true,
      paymentType: true,
      paymentExpiresAt: true,
      createdAt: true,
      user: { select: { email: true, name: true } },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  let expiredCount = 0;
  let paidSyncedCount = 0;
  let skippedCount = 0;

  for (const order of staleOrders) {
    const outcome = await reconcilePendingOrderRow(order);
    if (outcome === "EXPIRED") expiredCount += 1;
    else if (outcome === "PAID") paidSyncedCount += 1;
    else skippedCount += 1;
  }

  return {
    checkedCount: staleOrders.length,
    expiredCount,
    paidSyncedCount,
    skippedCount,
  };
}

export async function getUserOrders(userId: string) {
  return db.order.findMany({
    where: { userId },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getUserOrderByCode(userId: string, orderCode: string) {
  return db.order.findFirst({
    where: { userId, orderCode },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          variant: { select: { productId: true } },
        },
      },
      returnRequests: {
        orderBy: { createdAt: "desc" },
      },
      reviews: {
        where: { userId },
      },
    },
  });
}

export async function getUserAddresses(userId: string) {
  return db.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
}

export async function getUserWishlistCount(userId: string): Promise<number> {
  return db.wishlist.count({ where: { userId } });
}

export async function getUserWishlistProducts(userId: string) {
  const rows = await db.wishlist.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          brand: { select: { name: true, slug: true } },
          category: { select: { name: true, slug: true } },
          images: {
            select: { url: true, isPrimary: true, sortOrder: true },
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          },
          variants: {
            select: {
              id: true,
              sizeEu: true,
              sizeUs: true,
              sizeUk: true,
              sizeCm: true,
              skuVariant: true,
              price: true,
              compareAtPrice: true,
              stock: true,
              availabilityType: true,
              poEtaDays: true,
            },
            orderBy: { price: "asc" },
          },
          reviews: {
            select: { rating: true },
          },
        },
      },
    },
  });

  return rows.map((row) => {
    const p = row.product;
    const inStock = p.variants.filter((v) => v.stock > 0);
    const pool = inStock.length > 0 ? inStock : p.variants;
    const sorted = [...pool].sort((a, b) => a.price - b.price);
    const cheapest = sorted[0] ?? null;
    const priciest = sorted[sorted.length - 1] ?? null;
    const ready = inStock.filter((v) => v.availabilityType === "READY_STOCK");
    const po = inStock.filter((v) => v.availabilityType === "PRE_ORDER");
    const poEtas = po
      .map((v) => v.poEtaDays)
      .filter((d): d is number => d !== null);
    const reviewCount = p.reviews.length;
    const averageRating =
      reviewCount > 0
        ? Math.round(
            (p.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount) * 10
          ) / 10
        : null;

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      colorway: p.colorway,
      gender: p.gender,
      brandName: p.brand.name,
      brandSlug: p.brand.slug,
      categoryName: p.category.name,
      categorySlug: p.category.slug,
      primaryImageUrl: p.images[0]?.url ?? null,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      minPrice: cheapest?.price ?? 0,
      maxPrice: priciest?.price ?? 0,
      compareAtPrice: cheapest?.compareAtPrice ?? null,
      discountPercent:
        cheapest?.compareAtPrice && cheapest.compareAtPrice > cheapest.price
          ? Math.round(
              ((cheapest.compareAtPrice - cheapest.price) /
                cheapest.compareAtPrice) *
                100
            )
          : null,
      hasReadyStock: ready.length > 0,
      hasPreOrder: po.length > 0,
      minPoEtaDays: poEtas.length > 0 ? Math.min(...poEtas) : null,
      averageRating,
      reviewCount,
      totalStock: p.variants.reduce((sum, v) => sum + v.stock, 0),
      variantCount: p.variants.length,
      defaultVariant: ready[0] ?? cheapest,
    };
  });
}
