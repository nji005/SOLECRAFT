"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { getServerSession } from "@/server/auth";
import { validateAndCalculateVoucher } from "@/server/services/voucher.service";
import {
  createOrderWithCorePayment,
  reconcileSingleOrderPayment,
} from "@/server/services/order.service";
import { quoteShippingRates } from "@/server/services/shipping.service";
import type { ShippingQuoteResult } from "@/shared/types/shipping";
import type { SerializedPaymentOrder } from "@/shared/types/payment";
import {
  applyVoucherSchema,
  type ApplyVoucherInput,
} from "@/shared/schemas/voucher.schema";
import {
  createOrderSchema,
  type CreateOrderInput,
} from "@/shared/schemas/checkout.schema";

export async function previewVoucherAction(input: ApplyVoucherInput): Promise<{
  ok: boolean;
  code?: string;
  discountAmount?: number;
  serverSubtotal?: number;
  error?: string;
}> {
  const parsed = applyVoucherSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Permintaan voucher tidak valid.",
    };
  }

  const variantIds = Array.from(
    new Set(parsed.data.items.map((i) => i.variantId))
  );
  const variants = await db.productVariant.findMany({
    where: { id: { in: variantIds } },
    select: { id: true, price: true },
  });

  const priceMap = new Map(variants.map((v) => [v.id, v.price]));
  let serverSubtotal = 0;

  for (const item of parsed.data.items) {
    const unitPrice = priceMap.get(item.variantId);
    if (unitPrice === undefined) {
      return {
        ok: false,
        error: "Salah satu item di keranjang Anda sudah tidak tersedia.",
      };
    }
    serverSubtotal += unitPrice * item.quantity;
  }

  const session = await getServerSession();
  const check = await validateAndCalculateVoucher(
    parsed.data.code,
    serverSubtotal,
    db,
    session?.user?.id
  );

  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  return {
    ok: true,
    code: check.voucher.code,
    discountAmount: check.discountAmount,
    serverSubtotal,
  };
}

export async function createCheckoutOrderAction(
  input: CreateOrderInput
): Promise<{
  ok: boolean;
  orderCode?: string;
  paymentUrl?: string;
  totalAmount?: number;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return {
      ok: false,
      error: "Silakan masuk terlebih dahulu untuk menyelesaikan checkout.",
    };
  }

  const parsed = createOrderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data checkout tidak valid.",
    };
  }

  try {
    const result = await createOrderWithCorePayment({
      userId: session.user.id,
      userEmail: session.user.email,
      userName: session.user.name,
      input: parsed.data,
    });

    revalidatePath("/account/orders");
    revalidatePath("/products");

    return {
      ok: true,
      orderCode: result.orderCode,
      paymentUrl: `/payment/${result.orderCode}`,
      totalAmount: result.totalAmount,
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal memproses pesanan. Silakan coba lagi.",
    };
  }
}

export async function checkOrderPaymentStatusAction(
  orderCode: string
): Promise<{
  ok: boolean;
  order?: SerializedPaymentOrder;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { ok: false, error: "Silakan masuk untuk mengecek status pembayaran." };
  }

  const cleanCode = orderCode.trim();
  if (!cleanCode) {
    return { ok: false, error: "Kode pesanan tidak valid." };
  }

  try {
    const order = await reconcileSingleOrderPayment(session.user.id, cleanCode);
    if (!order) {
      return { ok: false, error: "Pesanan tidak ditemukan." };
    }

    if (order.status === "PAID" || order.status === "EXPIRED") {
      revalidatePath("/account/orders");
      revalidatePath(`/account/orders/${order.orderCode}`);
    }

    return { ok: true, order };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal memeriksa status pembayaran saat ini.",
    };
  }
}

export async function quoteCheckoutShippingAction(input: {
  addressId: string;
  totalPairs: number;
  subtotal: number;
  hasPreOrderItems: boolean;
}): Promise<{ ok: boolean; quote?: ShippingQuoteResult; error?: string }> {
  const session = await getServerSession();
  if (!session?.user) {
    return { ok: false, error: "Silakan masuk terlebih dahulu." };
  }

  const address = await db.address.findFirst({
    where: { id: input.addressId, userId: session.user.id },
    select: { city: true, province: true, postalCode: true },
  });

  if (!address) {
    return { ok: false, error: "Alamat pengiriman tidak ditemukan." };
  }

  const quote = await quoteShippingRates({
    city: address.city,
    province: address.province,
    postalCode: address.postalCode,
    totalPairs: Math.max(1, input.totalPairs),
    subtotal: Math.max(0, input.subtotal),
    hasPreOrderItems: input.hasPreOrderItems,
  });

  return { ok: true, quote };
}
