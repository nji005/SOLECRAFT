import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "@/server/auth";
import { PAYMENT_EXPIRY_MINUTES } from "@/server/midtrans";
import {
  getUserOrders,
  reconcileUserPendingOrders,
} from "@/server/services/order.service";
import {
  AccountOrdersClient,
  type SerializedOrder,
} from "@/frontend/components/storefront/AccountOrdersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pesanan Saya",
  description:
    "Pantau status pesanan SoleCraft, lanjutkan pembayaran, dan salin nomor resi pengiriman Anda.",
};

export default async function AccountOrdersPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/login?callbackUrl=/account/orders");
  }

  // Lazily reconcile overdue PENDING orders before loading the list
  await reconcileUserPendingOrders(session.user.id);

  const orders = await getUserOrders(session.user.id);

  const serialized: SerializedOrder[] = orders.map((o) => {
    const effectiveExpiresAt =
      o.paymentExpiresAt ??
      new Date(o.createdAt.getTime() + PAYMENT_EXPIRY_MINUTES * 60 * 1000);

    return {
      id: o.id,
      orderCode: o.orderCode,
      status: o.status,
      subtotal: o.subtotal,
      discountAmount: o.discountAmount,
      shippingCost: o.shippingCost,
      totalAmount: o.totalAmount,
      voucherCode: o.voucherCode,
      courier: o.courier,
      trackingNumber: o.trackingNumber,
      paymentType: o.paymentType,
      paymentMethod: o.paymentMethod,
      paymentBank: o.paymentBank,
      paymentExpiresAt: effectiveExpiresAt.toISOString(),
      createdAt: o.createdAt.toISOString(),
      items: o.items.map((item) => ({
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
  });

  return <AccountOrdersClient orders={serialized} />;
}
