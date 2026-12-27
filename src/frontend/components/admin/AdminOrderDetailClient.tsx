"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Cloud,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  ShieldCheck,
  Trash2,
  Truck,
  UploadCloud,
} from "lucide-react";
import type { AdminOrderDetail, LegitCheckPhoto } from "@/shared/types/admin";
import {
  resolveManualRefundAction,
  updateAdminOrderAction,
  updateOrderLegitCheckAction,
} from "@/app/actions/admin-order.actions";
import { SneakerImage } from "@/frontend/components/storefront/SneakerImage";
import { formatIDR } from "@/shared/utils/format-currency";
import {
  getAllowedNextOrderStatuses,
  isTerminalOrderStatus,
} from "@/shared/utils/order-status";
import { cn } from "@/frontend/lib/utils";

interface AdminOrderDetailClientProps {
  order: AdminOrderDetail;
}

const COURIER_PRESETS = [
  "JNE REG",
  "JNE YES",
  "J&T Express",
  "SiCepat BEST",
  "Paxel Same Day",
  "GoSend Instant",
  "GrabExpress",
];

function getStatusPillStyle(status: string): string {
  switch (status) {
    case "PAID":
    case "SHIPPED":
    case "DELIVERED":
      return "border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg";
    case "PENDING":
      return "border-badge-po-border bg-badge-po-bg text-badge-po-fg";
    case "PROCESSING":
      return "border-primary/30 bg-surface text-primary";
    case "CANCELLED":
    case "EXPIRED":
      return "border-badge-deal-border bg-badge-deal-bg text-destructive";
    default:
      return "border-border bg-surface text-muted-foreground";
  }
}

export function AdminOrderDetailClient({ order }: AdminOrderDetailClientProps) {
  const router = useRouter();
  const [status, setStatus] = React.useState(order.status);
  const [courier, setCourier] = React.useState(order.courier ?? "");
  const [trackingNumber, setTrackingNumber] = React.useState(
    order.trackingNumber ?? ""
  );
  const [notes, setNotes] = React.useState(order.notes ?? "");
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null);
  const [resolvingRefund, setResolvingRefund] = React.useState(false);
  const [refundError, setRefundError] = React.useState<string | null>(null);

  // Legit Check Proof state
  const lcInputRef = React.useRef<HTMLInputElement>(null);
  const [lcNotes, setLcNotes] = React.useState(order.legitCheckNotes ?? "");
  const [lcPhotos, setLcPhotos] = React.useState<LegitCheckPhoto[]>(
    order.legitCheckPhotos
  );
  const [lcRemovedIds, setLcRemovedIds] = React.useState<string[]>([]);
  const [lcUploading, setLcUploading] = React.useState(false);
  const [lcSaving, setLcSaving] = React.useState(false);
  const [lcError, setLcError] = React.useState<string | null>(null);
  const [lcSavedMsg, setLcSavedMsg] = React.useState<string | null>(null);

  async function handleLegitCheckUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setLcError(null);
    setLcUploading(true);

    try {
      const uploaded: LegitCheckPhoto[] = [];
      for (const file of Array.from(files)) {
        const sigRes = await fetch("/api/upload/signature", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ folder: "solecraft/legit-check" }),
        });
        const sigData = await sigRes.json();
        if (!sigRes.ok) {
          throw new Error(
            sigData.error ?? "Gagal meminta signature Cloudinary."
          );
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", sigData.apiKey);
        formData.append("timestamp", String(sigData.timestamp));
        formData.append("signature", sigData.signature);
        formData.append("folder", sigData.folder);

        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`,
          { method: "POST", body: formData }
        );
        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok || !uploadJson.secure_url || !uploadJson.public_id) {
          throw new Error(
            uploadJson.error?.message ?? "Unggah foto Legit Check gagal."
          );
        }

        uploaded.push({
          url: uploadJson.secure_url,
          publicId: uploadJson.public_id,
          caption: "",
        });
      }

      if (uploaded.length > 0) {
        setLcPhotos((prev) => [...prev, ...uploaded].slice(0, 10));
      }
    } catch (err) {
      setLcError(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      setLcUploading(false);
      if (lcInputRef.current) lcInputRef.current.value = "";
    }
  }

  function handleRemoveLegitCheckPhoto(index: number) {
    const target = lcPhotos[index];
    if (!target) return;
    setLcRemovedIds((prev) =>
      prev.includes(target.publicId) ? prev : [...prev, target.publicId]
    );
    setLcPhotos((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSaveLegitCheck(e: React.FormEvent) {
    e.preventDefault();
    setLcError(null);
    setLcSavedMsg(null);
    setLcSaving(true);

    const res = await updateOrderLegitCheckAction({
      orderId: order.id,
      legitCheckNotes: lcNotes.trim() || null,
      photos: lcPhotos.map((p) => ({
        url: p.url,
        publicId: p.publicId,
        caption: p.caption ?? "",
      })),
      removedPublicIds: lcRemovedIds,
    });

    setLcSaving(false);
    if (!res.ok) {
      setLcError(res.error ?? "Gagal menyimpan bukti Legit Check.");
      return;
    }

    setLcRemovedIds([]);
    setLcSavedMsg("Bukti Inspeksi & Legit Check berhasil disimpan.");
    router.refresh();
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);

    startTransition(async () => {
      const res = await updateAdminOrderAction({
        orderId: order.id,
        status,
        courier: courier.trim() || null,
        trackingNumber: trackingNumber.trim() || null,
        notes: notes.trim() || null,
      });

      if (!res.ok) {
        setError(res.error ?? "Failed to update order.");
        return;
      }

      setSavedMsg("Order status & shipment tracking saved.");
      router.refresh();
    });
  }

  async function handleResolveManualRefund() {
    setRefundError(null);
    setResolvingRefund(true);
    const res = await resolveManualRefundAction(order.id);
    setResolvingRefund(false);

    if (!res.ok) {
      setRefundError(res.error ?? "Gagal menyelesaikan penandaan refund.");
      return;
    }

    router.refresh();
  }

  const addr = order.shippingAddress;
  const allowedNextStatuses = getAllowedNextOrderStatuses(order.status);
  const selectableStatuses: Array<AdminOrderDetail["status"]> = [
    order.status,
    ...allowedNextStatuses,
  ];
  const terminalStatus = isTerminalOrderStatus(order.status);

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-border bg-background-alt px-6 py-4 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
            <span>Back to Orders</span>
          </Link>
          <span className="text-border">|</span>
          <h1 className="font-display text-xl font-bold text-foreground tabular-nums sm:text-2xl">
            {order.orderCode}
          </h1>
          <span
            className={cn(
              "rounded-full border px-3 py-0.5 text-xs font-semibold",
              getStatusPillStyle(order.status)
            )}
          >
            {order.status}
          </span>
        </div>

        <p className="text-xs text-muted-foreground tabular-nums">
          Placed{" "}
          {new Intl.DateTimeFormat("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }).format(new Date(order.createdAt))}
        </p>
      </header>

      {order.needsManualRefund && (
        <div className="px-6 pt-6 lg:px-8">
          <div
            role="alert"
            className="flex flex-wrap items-start justify-between gap-4 rounded-[8px] border border-destructive/40 bg-badge-deal-bg p-4 text-destructive"
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 stroke-[1.75]"
                aria-hidden="true"
              />
              <div className="space-y-1 text-xs leading-relaxed">
                <p className="text-sm font-bold">
                  Perlu Pengembalian Dana Manual (Manual Refund Required)
                </p>
                <p>
                  Pesanan berbayar ini berstatus <strong>{order.status}</strong>{" "}
                  (baik karena pembatalan pesanan yang sudah dibayar oleh Admin
                  maupun pembayaran Midtrans terlambat) dan stok telah
                  dikembalikan. Verifikasi transaksi di Midtrans Dashboard (ID:{" "}
                  <span className="font-semibold tabular-nums">
                    {order.midtransTransactionId ?? "—"}
                  </span>
                  ) lalu proses pengembalian dana manual ke pembeli.
                </p>
                {refundError && (
                  <p className="font-semibold text-destructive">{refundError}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={resolvingRefund}
              onClick={handleResolveManualRefund}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[4px] border border-destructive/40 bg-background px-4 text-xs font-semibold text-destructive transition-colors hover:bg-destructive hover:text-white disabled:opacity-60"
            >
              {resolvingRefund ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5 stroke-[1.75]" />
              )}
              <span>Tandai Refund Selesai</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 p-6 lg:p-8 xl:grid-cols-12">
        {/* Left Column (8 cols): Items & Payment Summary */}
        <div className="flex flex-col gap-5 xl:col-span-8">
          {/* Order Items Card */}
          <section className="rounded-[8px] border border-border bg-background p-6">
            <div className="mb-5 flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 stroke-[1.5] text-primary" />
                <h2 className="font-display text-base font-semibold text-foreground">
                  Ordered Sneakers ({order.itemsCount} pair
                  {order.itemsCount === 1 ? "" : "s"})
                </h2>
              </div>
              <span className="text-xs text-muted-foreground">
                Price &amp; SKU Snapshot
              </span>
            </div>

            <div className="divide-y divide-border">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[6px] border border-border bg-surface">
                      <SneakerImage
                        src={item.imageUrl}
                        alt={item.productName}
                        sku={item.sku}
                        sizes="64px"
                      />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        SKU: {item.sku} · Size EU {item.sizeEu} · Qty{" "}
                        {item.quantity}
                      </p>
                      <span
                        className={cn(
                          "mt-1.5 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                          item.availabilityType === "READY_STOCK"
                            ? "border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg"
                            : "border-badge-po-border bg-badge-po-bg text-badge-po-fg"
                        )}
                      >
                        {item.availabilityType === "READY_STOCK"
                          ? "Ready Stock"
                          : "Pre-Order"}
                      </span>
                    </div>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="text-sm font-bold text-foreground">
                      {formatIDR(item.unitPrice * item.quantity)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatIDR(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Payment Breakdown Card */}
          <section className="rounded-[8px] border border-border bg-background p-6">
            <div className="mb-5 flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 stroke-[1.5] text-primary" />
                <h2 className="font-display text-base font-semibold text-foreground">
                  Payment &amp; Midtrans Details
                </h2>
              </div>
              {order.paidAt && (
                <span className="text-xs font-medium text-badge-ready-fg tabular-nums">
                  Paid{" "}
                  {new Intl.DateTimeFormat("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(order.paidAt))}
                </span>
              )}
            </div>

            <dl className="flex flex-col gap-2.5 text-sm tabular-nums">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="font-medium text-foreground">
                  {formatIDR(order.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">
                  Voucher Discount{" "}
                  {order.voucherCode ? `(${order.voucherCode})` : ""}
                </dt>
                <dd className="font-medium text-badge-ready-fg">
                  -{formatIDR(order.discountAmount)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Shipping Cost</dt>
                <dd className="font-medium text-foreground">
                  {order.shippingCost === 0
                    ? "Free"
                    : formatIDR(order.shippingCost)}
                </dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-border pt-3 text-base font-bold text-foreground">
                <dt>Total Charged</dt>
                <dd>{formatIDR(order.totalAmount)}</dd>
              </div>
            </dl>

            <div className="mt-5 grid grid-cols-1 gap-3 rounded-[6px] border border-border bg-background-alt p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Payment Channel
                </p>
                <p className="mt-0.5 font-medium text-foreground">
                  {order.paymentType
                    ? order.paymentType.replace(/_/g, " ").toUpperCase()
                    : "Midtrans Snap (Awaiting Selection)"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Midtrans Transaction ID
                </p>
                <p className="mt-0.5 font-medium text-foreground tabular-nums">
                  {order.midtransTransactionId ?? "—"}
                </p>
              </div>
            </div>
          </section>

          {/* Legit Check Inspection Proof Card */}
          <section className="rounded-[8px] border border-border bg-background p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 stroke-[1.5] text-primary" />
                <h2 className="font-display text-base font-semibold text-foreground">
                  Bukti Inspeksi &amp; Legit Check
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] text-muted-foreground">
                <Cloud className="h-3 w-3 text-primary" />
                <span>Cloudinary Signed Upload</span>
              </span>
            </div>

            {lcError && (
              <p
                role="alert"
                className="mb-4 rounded-[6px] border border-badge-deal-border bg-badge-deal-bg px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                {lcError}
              </p>
            )}

            {lcSavedMsg && (
              <div className="mb-4 flex items-center gap-2 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg px-3.5 py-2.5 text-xs font-medium text-badge-ready-fg">
                <Check className="h-4 w-4 shrink-0" />
                <span>{lcSavedMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveLegitCheck} className="flex flex-col gap-4">
              <div
                role="button"
                tabIndex={0}
                onClick={() => lcInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    lcInputRef.current?.click();
                  }
                }}
                className="cursor-pointer rounded-[6px] border border-dashed border-primary/40 bg-background-alt p-4 text-center transition-colors hover:border-primary hover:bg-surface"
              >
                <input
                  ref={lcInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => handleLegitCheckUpload(e.target.files)}
                  className="hidden"
                />
                {lcUploading ? (
                  <div className="flex items-center justify-center gap-2 py-2 text-xs font-medium text-primary">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Mengunggah foto bukti ke Cloudinary...</span>
                  </div>
                ) : (
                  <div className="py-1">
                    <UploadCloud className="mx-auto mb-1 h-5 w-5 stroke-[1.5] text-primary" />
                    <p className="text-xs font-medium text-foreground">
                      Unggah foto box tag, jahitan insole, UV-light &amp; segel
                      SoleCraft
                    </p>
                  </div>
                )}
              </div>

              {lcPhotos.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {lcPhotos.map((photo, idx) => (
                    <div
                      key={`${photo.publicId}-${idx}`}
                      className="group relative aspect-square overflow-hidden rounded-[6px] border border-border bg-surface"
                    >
                      <SneakerImage
                        src={photo.url}
                        alt={`Legit check ${idx + 1}`}
                        sizes="180px"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveLegitCheckPhoto(idx)}
                        aria-label={`Hapus foto bukti ${idx + 1}`}
                        className="absolute top-1.5 right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-border bg-background/95 text-destructive hover:border-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label
                  htmlFor="lc-notes"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Catatan Inspeksi Keaslian (Ditampilkan ke Pembeli)
                </label>
                <textarea
                  id="lc-notes"
                  rows={3}
                  value={lcNotes}
                  onChange={(e) => setLcNotes(e.target.value)}
                  placeholder="Contoh: Lulus inspeksi 6-titik (box label, jahitan strobel, UV scan, size tag). Segel SoleCraft #LC-882 terpasang."
                  className="w-full rounded-[4px] border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={lcSaving || lcUploading}
                  className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                >
                  {lcSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Simpan Bukti Legit Check</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Column (4 cols): Fulfillment Controls & Shipping Address */}
        <div className="flex flex-col gap-5 xl:col-span-4">
          {/* Update Status & Tracking Form */}
          <section className="rounded-[8px] border border-border bg-background p-6">
            <div className="mb-5 flex items-center gap-2 border-b border-border pb-4">
              <Truck className="h-4 w-4 stroke-[1.5] text-primary" />
              <h2 className="font-display text-base font-semibold text-foreground">
                Status &amp; Shipment Tracking
              </h2>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-[6px] border border-badge-deal-border bg-badge-deal-bg px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                {error}
              </div>
            )}

            {savedMsg && (
              <div className="mb-4 flex items-center gap-2 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg px-3.5 py-2.5 text-xs font-medium text-badge-ready-fg">
                <Check className="h-4 w-4 shrink-0" />
                <span>{savedMsg}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="order-status"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Order Status
                </label>
                <select
                  id="order-status"
                  value={status}
                  disabled={terminalStatus}
                  onChange={(e) =>
                    setStatus(e.target.value as AdminOrderDetail["status"])
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring disabled:bg-background-alt disabled:text-muted-foreground"
                >
                  {selectableStatuses.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                {terminalStatus && (
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Status <strong>{order.status}</strong> is final and cannot
                    be transitioned further. You can still update notes.
                  </p>
                )}
                {(status === "CANCELLED" || status === "EXPIRED") &&
                  order.status !== "CANCELLED" &&
                  order.status !== "EXPIRED" && (
                    <p className="mt-1.5 text-[11px] font-medium text-destructive">
                      Saving as {status} will automatically restore deducted
                      variant stock.
                    </p>
                  )}
              </div>

              <div>
                <label
                  htmlFor="order-courier"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Courier
                </label>
                <input
                  id="order-courier"
                  type="text"
                  list="solecraft-couriers"
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                  placeholder="e.g. JNE REG, J&T Express, Paxel"
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <datalist id="solecraft-couriers">
                  {COURIER_PRESETS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="order-resi"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Tracking Number (Nomor Resi)
                </label>
                <input
                  id="order-resi"
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="e.g. JNE0182938192ID"
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label
                  htmlFor="order-notes"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Order / Fulfillment Notes
                </label>
                <textarea
                  id="order-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Double-box packed, legit-check card #4921 enclosed..."
                  className="w-full rounded-[4px] border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Update Order &amp; Tracking</span>
              </button>
            </form>
          </section>

          {/* Shipping Address Snapshot Card */}
          <section className="rounded-[8px] border border-border bg-background p-6">
            <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
              <MapPin className="h-4 w-4 stroke-[1.5] text-primary" />
              <h2 className="font-display text-base font-semibold text-foreground">
                Customer &amp; Shipping Snapshot
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-foreground">
                  {order.customerName}
                </p>
                <p className="text-muted-foreground">{order.customerEmail}</p>
              </div>

              <div className="rounded-[6px] border border-border bg-background-alt p-3.5 leading-relaxed">
                {addr.label && (
                  <span className="mb-1.5 inline-block rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-foreground uppercase">
                    {addr.label}
                  </span>
                )}
                <p className="font-semibold text-foreground">
                  {addr.recipientName ?? order.customerName}
                </p>
                {addr.phone && (
                  <p className="text-muted-foreground tabular-nums">
                    {addr.phone}
                  </p>
                )}
                <p className="mt-1 text-foreground">
                  {addr.streetAddress ?? "—"}
                </p>
                <p className="text-muted-foreground">
                  {[addr.city, addr.province, addr.postalCode]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                {addr.notes && (
                  <p className="mt-1.5 text-[11px] text-muted-foreground italic">
                    Note: {addr.notes}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
