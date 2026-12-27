import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "@/server/auth";
import { reconcileSingleOrderPayment } from "@/server/services/order.service";
import { PaymentInstructionClient } from "@/frontend/components/storefront/PaymentInstructionClient";

export const dynamic = "force-dynamic";

interface PaymentPageProps {
  params: Promise<{ orderCode: string }>;
}

export async function generateMetadata({
  params,
}: PaymentPageProps): Promise<Metadata> {
  const { orderCode } = await params;
  return {
    title: `Pembayaran ${orderCode}`,
    description:
      "Selesaikan pembayaran pesanan SoleCraft Anda melalui Virtual Account, QRIS, atau GoPay.",
  };
}

export default async function PaymentInstructionPage({
  params,
}: PaymentPageProps) {
  const { orderCode } = await params;
  const session = await getServerSession();

  if (!session?.user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/payment/${orderCode}`)}`);
  }

  const order = await reconcileSingleOrderPayment(session.user.id, orderCode);

  if (!order) {
    notFound();
  }

  return <PaymentInstructionClient initialOrder={order} />;
}
