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
    <div className="flex flex-col gap-6">
      {/* Back Link */}
      <div>
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
          <span>Kembali ke Riwayat Pesanan</span>
        </Link>
      </div>

      {/* Expired Notification Banner */}
      {order.status === "EXPIRED" && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-4 rounded-[6px] border border-destructive/30 bg-[#FEF2F2] px-5 py-4 text-sm text-destructive"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">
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
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[4px] bg-primary px-4 text-xs font-semibold tracking-[0.08em] text-primary-foreground uppercase hover:bg-primary-hover"
          >
            <span>Belanja Lagi</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Optional Post-Checkout Banner */}
      {(query.payment === "success" || query.created === "1") && (
        <div className="flex items-start gap-3 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg px-5 py-4 text-sm text-badge-ready-fg">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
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
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-background-alt px-6 py-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-text-muted uppercase">
              KODE PESANAN
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-foreground tabular-nums">
              {order.orderCode}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Dipesan pada {formattedDate} WIB
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1 text-xs font-semibold text-foreground">
              <Clock className="h-3.5 w-3.5 stroke-[1.5] text-primary" />
              {ORDER_STATUS_LABELS[order.status] ?? order.status}
            </span>
            {order.status === "PENDING" && (
              <Link
                href={`/payment/${order.orderCode}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-[4px] bg-primary px-4 text-xs font-semibold tracking-[0.08em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
              >
                <span>Lanjutkan Pembayaran</span>
                <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        {/* Shipment Tracking Banner */}
        {order.trackingNumber && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-6 py-3.5 text-sm">
            <div className="flex items-center gap-2 text-foreground">
              <Truck
                className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
                aria-hidden="true"
              />
              <span className="tabular-nums">
                {order.courier ?? "Kurir"} · Nomor Resi:{" "}
                <strong>{order.trackingNumber}</strong>
              </span>
            </div>
            <span className="text-xs font-medium text-badge-ready-fg">
              Pengiriman Double-Box Berasuransi
            </span>
          </div>
        )}

        {/* Itemized Sneakers */}
        <div className="divide-y divide-border px-6">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 py-5"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[8px] border border-border bg-surface">
                  <SneakerImage
                    src={item.imageUrl}
                    alt={item.productName}
                    sku={item.sku}
                    sizes="64px"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    {item.productName}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    SKU: {item.sku} · EU {item.sizeEu} ·{" "}
                    {item.availabilityType === "READY_STOCK"
                      ? "Ready Stock"
                      : "Pre-Order (Est. 7–14 Hari)"}{" "}
                    · Jumlah {item.quantity}
                  </p>
                </div>
              </div>
              <p className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                {formatIDR(item.unitPrice * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom 2-Column Summary: Shipping Address + Payment Breakdown */}
        <div className="grid grid-cols-1 gap-6 border-t border-border bg-background-alt p-6 md:grid-cols-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-text-muted uppercase">
              <MapPin className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
              <span>Alamat Pengiriman</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-foreground">
              {address?.recipientName} ({address?.label})
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {address?.streetAddress}, {address?.city}, {address?.province}{" "}
              {address?.postalCode}
            </p>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
              {address?.phone}
            </p>
            {order.notes && (
              <p className="mt-2 text-xs text-muted-foreground">
                Catatan: {order.notes}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium text-foreground tabular-nums">
                {formatIDR(order.subtotal)}
              </span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Diskon Voucher{" "}
                  {order.voucherCode ? `(${order.voucherCode})` : ""}
                </span>
                <span className="font-medium text-badge-ready-fg tabular-nums">
                  -{formatIDR(order.discountAmount)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                Ongkos Kirim ({order.courier ?? "Berasuransi"})
              </span>
              <span className="font-medium text-foreground tabular-nums">
                {order.shippingCost === 0
                  ? "GRATIS"
                  : formatIDR(order.shippingCost)}
              </span>
            </div>
            {(paymentMeta || order.paymentBank) && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Metode Pembayaran</span>
                <span className="font-medium text-foreground">
                  {paymentMeta?.name ?? order.paymentBank}
                </span>
              </div>
            )}
            <div className="mt-2 flex items-baseline justify-between border-t border-border pt-3">
              <span className="font-semibold text-foreground">
                Total Pembayaran
              </span>
              <span className="font-display text-lg font-bold text-foreground tabular-nums">
                {formatIDR(order.totalAmount)}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck
                className="h-3.5 w-3.5 stroke-[1.5] text-primary"
                aria-hidden="true"
              />
              <span>Dilindungi Jaminan 100% Authentic Legit Check</span>
            </div>
          </div>
        </div>
      </div>

      {/* Legit Check Proof Card (shown when admin uploaded inspection notes or photos) */}
      {(order.legitCheckNotes || legitCheckPhotos.length > 0) && (
        <section className="rounded-[8px] border border-border bg-background p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-border pb-4">
            <ShieldCheck
              className="h-4 w-4 stroke-[1.75] text-badge-ready-fg"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-display text-base font-semibold text-foreground">
                Bukti Inspeksi &amp; Keaslian (Legit Check)
              </h3>
              <p className="text-xs text-muted-foreground">
                Dokumentasi resmi hasil verifikasi fisik oleh tim SoleCraft
                Jakarta sebelum pengemasan.
              </p>
            </div>
          </div>

          {order.legitCheckNotes && (
            <p className="mb-4 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg px-4 py-3 text-sm leading-relaxed text-badge-ready-fg">
              {order.legitCheckNotes}
            </p>
          )}

          {legitCheckPhotos.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
