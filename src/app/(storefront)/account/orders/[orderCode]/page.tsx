import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { getServerSession } from "@/server/auth";
import {
  getUserOrderByCode,
  reconcileSingleOrderPayment,
  type ShippingAddressSnapshot,
} from "@/server/services/order.service";
import { getPaymentMethodById } from "@/shared/types/payment";
import { formatIDR } from "@/shared/utils/format-currency";
import { SneakerImage } from "@/frontend/components/storefront/SneakerImage";
import { ReturnRequestSection } from "@/frontend/components/storefront/ReturnRequestSection";
import {
  OrderReviewSection,
  type ReviewableOrderProduct,
} from "@/frontend/components/storefront/OrderReviewSection";
import type { LegitCheckPhoto } from "@/shared/types/admin";

export const dynamic = "force-dynamic";

interface OrderDetailPageProps {
  params: Promise<{ orderCode: string }>;
  searchParams: Promise<{ payment?: string; created?: string }>;
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Menunggu Pembayaran",
  PAID: "Sudah Dibayar",
  PROCESSING: "Diproses & Legit Check",
  SHIPPED: "Sedang Dikirim",
  DELIVERED: "Selesai Diterima",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
};

export async function generateMetadata({
  params,
}: OrderDetailPageProps): Promise<Metadata> {
  const { orderCode } = await params;
  return { title: `Pesanan ${orderCode}` };
}

export default async function AccountOrderDetailPage({
  params,
  searchParams,
}: OrderDetailPageProps) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/login?callbackUrl=/account/orders");
  }

  const [{ orderCode }, query] = await Promise.all([params, searchParams]);
  await reconcileSingleOrderPayment(session.user.id, orderCode);
  const order = await getUserOrderByCode(session.user.id, orderCode);

  if (!order) {
    notFound();
  }

  const paymentMeta = getPaymentMethodById(order.paymentMethod);

  const address =
    order.shippingAddressJson as unknown as ShippingAddressSnapshot;
  const formattedDate = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(order.createdAt);

  const returnRequests = order.returnRequests.map((r) => ({
    id: r.id,
    type: r.type,
    reason: r.reason,
    requestedSizeEu: r.requestedSizeEu,
    evidenceImageUrl: r.evidenceImageUrl,
    status: r.status,
    adminNote: r.adminNote,
    createdAt: r.createdAt.toISOString(),
  }));

  const legitCheckPhotos = Array.isArray(order.legitCheckPhotosJson)
    ? (order.legitCheckPhotosJson as unknown as LegitCheckPhoto[])
    : [];

  const reviewByProductId = new Map(
    order.reviews.map((r) => [r.productId, { rating: r.rating, comment: r.comment }])
  );

  const seenProductIds = new Set<string>();
  const reviewableProducts: ReviewableOrderProduct[] = [];
  for (const item of order.items) {
    const productId = item.variant?.productId;
    if (!productId || seenProductIds.has(productId)) continue;
    seenProductIds.add(productId);
    reviewableProducts.push({
      productId,
      productName: item.productName,
      sku: item.sku,
      sizeEu: item.sizeEu,
      existingReview: reviewByProductId.get(productId) ?? null,
    });
  }

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {/* Back Link */}
      <div>
        <Link
          href="/account/orders"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground lg:min-h-0 lg:text-sm"
        >
          <ArrowLeft className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
          <span>Kembali ke Riwayat Pesanan</span>
        </Link>
      </div>

      {/* Expired Notification Banner */}
      {order.status === "EXPIRED" && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-[6px] border border-badge-deal-border bg-badge-deal-bg p-4 text-sm text-destructive sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-4 lg:px-5 lg:py-4"
        >
          <div className="flex items-start gap-2.5 lg:gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-semibold lg:text-sm">
                Batas Waktu Pembayaran Telah Berakhir (Kedaluwarsa)
              </p>
              <p className="mt-0.5 text-xs leading-relaxed">
                Pesanan ini otomatis dibatalkan karena melewati batas waktu
                pembayaran 15 menit. Stok sepatu dan kuota voucher Anda telah
                dikembalikan.
              </p>
            </div>
          </div>
          <Link
            href="/products"
            className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-[4px] bg-primary px-4 text-xs font-semibold tracking-[0.08em] text-primary-foreground uppercase hover:bg-primary-hover sm:h-9 sm:min-h-0 sm:w-auto"
          >
            <span>Belanja Lagi</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Optional Post-Checkout Banner */}
      {(query.payment === "success" || query.created === "1") && (
        <div className="flex items-start gap-2.5 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg p-4 text-xs text-badge-ready-fg lg:gap-3 lg:px-5 lg:py-4 lg:text-sm">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-semibold">
              {query.payment === "success"
                ? "Pembayaran diterima! Terima kasih telah berbelanja di SoleCraft."
                : `Pesanan ${order.orderCode} berhasil dibuat dan stok telah dikunci.`}
            </p>
            <p className="mt-0.5 text-xs">
              {order.status === "PENDING"
                ? "Selesaikan pembayaran melalui Midtrans dalam 15 menit untuk mengonfirmasi pesanan Anda."
                : "Tim autentikasi Jakarta kami sedang menyiapkan sepatu Anda untuk Legit Check & pengiriman double-box."}
            </p>
          </div>
        </div>
      )}

      {/* Order Header Card */}
      <div className="overflow-hidden rounded-[8px] border border-border bg-background">
        <div className="flex flex-col gap-3 border-b border-border bg-background-alt p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 lg:px-6 lg:py-5">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-text-muted uppercase">
              KODE PESANAN
            </p>
            <h2 className="mt-0.5 truncate font-display text-lg font-bold text-foreground tabular-nums lg:text-xl">
              {order.orderCode}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              Dipesan pada {formattedDate} WIB
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-foreground lg:px-3.5">
              <Clock className="h-3.5 w-3.5 stroke-[1.5] text-primary" />
              {ORDER_STATUS_LABELS[order.status] ?? order.status}
            </span>
            {order.status === "PENDING" && (
              <Link
                href={`/payment/${order.orderCode}`}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[4px] bg-primary px-4 text-xs font-semibold tracking-[0.08em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover sm:h-10 sm:min-h-0 sm:w-auto"
              >
                <span>Lanjutkan Pembayaran</span>
                <ArrowRight
                  className="h-3.5 w-3.5 stroke-[1.5]"
                  aria-hidden="true"
                />
              </Link>
            )}
          </div>
        </div>

        {/* Shipment Tracking Banner */}
        {order.trackingNumber && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3 text-xs lg:gap-3 lg:px-6 lg:py-3.5 lg:text-sm">
            <div className="flex min-w-0 items-center gap-2 text-foreground">
              <Truck
                className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
                aria-hidden="true"
              />
              <span className="break-all tabular-nums">
                {order.courier ?? "Kurir"} · Nomor Resi:{" "}
                <strong>{order.trackingNumber}</strong>
              </span>
            </div>
            <span className="text-[11px] font-medium text-badge-ready-fg lg:text-xs">
              Pengiriman Double-Box Berasuransi
            </span>
          </div>
        )}

        {/* Itemized Sneakers */}
        <div className="divide-y divide-border px-4 lg:px-6">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 py-4 lg:gap-4 lg:py-5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 lg:gap-4">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[6px] border border-border bg-surface lg:h-16 lg:w-16 lg:rounded-[8px]">
                  <SneakerImage
                    src={item.imageUrl}
                    alt={item.productName}
                    sku={item.sku}
                    sizes="64px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-foreground lg:whitespace-normal lg:text-sm">
                    {item.productName}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums lg:mt-1 lg:text-xs">
                    SKU: {item.sku} · EU {item.sizeEu} ·{" "}
                    {item.availabilityType === "READY_STOCK"
                      ? "Ready Stock"
                      : "Pre-Order (Est. 7–14 Hari)"}{" "}
                    · Jumlah {item.quantity}
                  </p>
                  <p className="mt-1 text-[13px] font-bold text-foreground tabular-nums sm:hidden">
                    {formatIDR(item.unitPrice * item.quantity)}
                  </p>
                </div>
              </div>
              <p className="hidden shrink-0 text-sm font-semibold text-foreground tabular-nums sm:block">
                {formatIDR(item.unitPrice * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom 2-Column Summary: Shipping Address + Payment Breakdown */}
        <div className="grid grid-cols-1 gap-5 border-t border-border bg-background-alt p-4 md:grid-cols-2 lg:gap-6 lg:p-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-text-muted uppercase">
              <MapPin className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
              <span>Alamat Pengiriman</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-foreground">
              {address?.recipientName} ({address?.label})
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground lg:text-sm">
              {address?.streetAddress}, {address?.city}, {address?.province}{" "}
              {address?.postalCode}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums lg:text-sm">
              {address?.phone}
            </p>
            {order.notes && (
              <p className="mt-2 text-xs text-muted-foreground">
                Catatan: {order.notes}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-4 text-xs md:border-t-0 md:pt-0 lg:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium text-foreground tabular-nums">
                {formatIDR(order.subtotal)}
              </span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-muted-foreground">
                  Diskon Voucher{" "}
                  {order.voucherCode ? `(${order.voucherCode})` : ""}
                </span>
                <span className="shrink-0 font-medium text-badge-ready-fg tabular-nums">
                  -{formatIDR(order.discountAmount)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-muted-foreground">
                Ongkos Kirim ({order.courier ?? "Berasuransi"})
              </span>
              <span className="shrink-0 font-medium text-foreground tabular-nums">
                {order.shippingCost === 0
                  ? "GRATIS"
                  : formatIDR(order.shippingCost)}
              </span>
            </div>
            {(paymentMeta || order.paymentBank) && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Metode Pembayaran</span>
                <span className="truncate font-medium text-foreground">
                  {paymentMeta?.name ?? order.paymentBank}
                </span>
              </div>
            )}
            <div className="mt-2 flex items-baseline justify-between border-t border-border pt-3">
              <span className="font-semibold text-foreground">
                Total Pembayaran
              </span>
              <span className="font-display text-base font-bold text-foreground tabular-nums lg:text-lg">
                {formatIDR(order.totalAmount)}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 stroke-[1.5] text-primary"
                aria-hidden="true"
              />
              <span>Dilindungi Jaminan 100% Authentic Legit Check</span>
            </div>
          </div>
        </div>
      </div>

      {/* Legit Check Proof Card (shown when admin uploaded inspection notes or photos) */}
      {(order.legitCheckNotes || legitCheckPhotos.length > 0) && (
        <section className="rounded-[8px] border border-border bg-background p-4 lg:p-6">
          <div className="mb-4 flex items-start gap-2 border-b border-border pb-3.5 lg:items-center lg:pb-4">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.75] text-badge-ready-fg lg:mt-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h3 className="font-display text-[15px] font-semibold text-foreground lg:text-base">
                Bukti Inspeksi &amp; Keaslian (Legit Check)
              </h3>
              <p className="text-xs text-muted-foreground">
                Dokumentasi resmi hasil verifikasi fisik oleh tim SoleCraft
                Jakarta sebelum pengemasan.
              </p>
            </div>
          </div>

          {order.legitCheckNotes && (
            <p className="mb-4 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg px-3.5 py-2.5 text-xs leading-relaxed text-badge-ready-fg lg:px-4 lg:py-3 lg:text-sm">
              {order.legitCheckNotes}
            </p>
          )}

          {legitCheckPhotos.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              {legitCheckPhotos.map((photo, idx) => (
                <a
                  key={`${photo.publicId}-${idx}`}
                  href={photo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative aspect-square overflow-hidden rounded-[6px] border border-border bg-surface"
                >
                  <SneakerImage
                    src={photo.url}
                    alt={`Bukti Legit Check ${idx + 1}`}
                    sizes="220px"
                  />
                </a>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Verified Buyer Reviews Section (DELIVERED orders) */}
      <OrderReviewSection
        orderId={order.id}
        orderStatus={order.status}
        products={reviewableProducts}
      />

      {/* 7-Day Size Exchange & Return Section */}
      <ReturnRequestSection
        orderId={order.id}
        orderStatus={order.status}
        deliveredAtIso={(order.deliveredAt ?? order.updatedAt).toISOString()}
        existingRequests={returnRequests}
      />
    </div>
  );
}
