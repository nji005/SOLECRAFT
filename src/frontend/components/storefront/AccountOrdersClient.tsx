"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Loader2,
  Package,
  Truck,
} from "lucide-react";
import { checkOrderPaymentStatusAction } from "@/app/actions/checkout.actions";
import { getPaymentMethodById } from "@/shared/types/payment";
import { formatIDR } from "@/shared/utils/format-currency";
import { cn } from "@/frontend/lib/utils";
import { SneakerImage } from "./SneakerImage";

export interface SerializedOrderItem {
  id: string;
  productName: string;
  sku: string;
  sizeEu: string;
  availabilityType: "READY_STOCK" | "PRE_ORDER";
  unitPrice: number;
  quantity: number;
  imageUrl: string | null;
}

export interface SerializedOrder {
  id: string;
  orderCode: string;
  status:
    | "PENDING"
    | "PAID"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | "EXPIRED";
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  voucherCode: string | null;
  courier: string | null;
  trackingNumber: string | null;
  paymentType: string | null;
  paymentMethod: string | null;
  paymentBank: string | null;
  paymentExpiresAt: string | null;
  createdAt: string;
  items: SerializedOrderItem[];
}

type OrderTabKey = "all" | "pending" | "processing" | "shipped" | "completed";

function matchesTab(order: SerializedOrder, tab: OrderTabKey): boolean {
  if (tab === "all") return true;
  if (tab === "pending") return order.status === "PENDING";
  if (tab === "processing")
    return order.status === "PAID" || order.status === "PROCESSING";
  if (tab === "shipped") return order.status === "SHIPPED";
  if (tab === "completed")
    return (
      order.status === "DELIVERED" ||
      order.status === "CANCELLED" ||
      order.status === "EXPIRED"
    );
  return true;
}

function getStatusPresentation(order: SerializedOrder): {
  label: string;
  textClass: string;
  dotClass: string;
} {
  const hasPo = order.items.some((i) => i.availabilityType === "PRE_ORDER");
  switch (order.status) {
    case "PENDING":
      return {
        label: "Menunggu Pembayaran",
        textClass: "text-badge-po-fg",
        dotClass: "bg-badge-po-fg",
      };
    case "PAID":
    case "PROCESSING":
      return {
        label: hasPo ? "Diproses (Pre-Order)" : "Diproses",
        textClass: "text-primary",
        dotClass: "bg-primary",
      };
    case "SHIPPED":
      return {
        label: "Dikirim",
        textClass: "text-badge-ready-fg",
        dotClass: "bg-badge-ready-fg",
      };
    case "DELIVERED":
      return {
        label: "Selesai Diterima",
        textClass: "text-badge-ready-fg",
        dotClass: "bg-badge-ready-fg",
      };
    case "EXPIRED":
      return {
        label: "Kedaluwarsa",
        textClass: "text-destructive",
        dotClass: "bg-destructive",
      };
    case "CANCELLED":
      return {
        label: "Dibatalkan",
        textClass: "text-destructive",
        dotClass: "bg-destructive",
      };
  }
}

function formatOrderDate(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

function formatPaymentNote(order: SerializedOrder): string {
  if (order.voucherCode && order.discountAmount > 0) {
    return `Voucher ${order.voucherCode} digunakan`;
  }
  const methodMeta = getPaymentMethodById(order.paymentMethod);
  if (methodMeta) {
    return order.status === "PENDING"
      ? methodMeta.name
      : `Dibayar via ${methodMeta.name}`;
  }
  if (order.paymentBank) {
    return order.status === "PENDING"
      ? order.paymentBank
      : `Dibayar via ${order.paymentBank}`;
  }
  if (order.paymentType) {
    const clean = order.paymentType.replace(/_/g, " ").toUpperCase();
    return order.status === "PENDING"
      ? `Midtrans ${clean}`
      : `Dibayar via ${clean}`;
  }
  return order.status === "PENDING"
    ? "Midtrans"
    : "Pembayaran Midtrans Terverifikasi";
}

function formatShortCountdown(remainingSec: number): string {
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function AccountOrdersClient({ orders }: { orders: SerializedOrder[] }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<OrderTabKey>("all");
  const [copiedTracking, setCopiedTracking] = React.useState<string | null>(
    null
  );
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());
  const [reconcilingCodes, setReconcilingCodes] = React.useState<string[]>([]);
  const triggeredExpireRef = React.useRef<Set<string>>(new Set());

  const hasPendingOrders = React.useMemo(
    () => orders.some((o) => o.status === "PENDING"),
    [orders]
  );

  React.useEffect(() => {
    if (!hasPendingOrders) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasPendingOrders]);

  // Automatically reconcile any PENDING order whose countdown reaches 00:00 while viewing /account/orders
  React.useEffect(() => {
    if (!hasPendingOrders) return;

    const justExpired = orders.filter((order) => {
      if (order.status !== "PENDING" || !order.paymentExpiresAt) return false;
      if (triggeredExpireRef.current.has(order.orderCode)) return false;
      return new Date(order.paymentExpiresAt).getTime() <= nowMs;
    });

    if (justExpired.length === 0) return;

    for (const order of justExpired) {
      triggeredExpireRef.current.add(order.orderCode);
    }

    const codes = justExpired.map((o) => o.orderCode);
    setReconcilingCodes((prev) => Array.from(new Set([...prev, ...codes])));

    void Promise.all(codes.map((code) => checkOrderPaymentStatusAction(code)))
      .then(() => {
        router.refresh();
      })
      .finally(() => {
        setReconcilingCodes((prev) => prev.filter((c) => !codes.includes(c)));
      });
  }, [hasPendingOrders, nowMs, orders, router]);

  const counts = React.useMemo(
    () => ({
      all: orders.length,
      pending: orders.filter((o) => matchesTab(o, "pending")).length,
      processing: orders.filter((o) => matchesTab(o, "processing")).length,
      shipped: orders.filter((o) => matchesTab(o, "shipped")).length,
      completed: orders.filter((o) => matchesTab(o, "completed")).length,
    }),
    [orders]
  );

  const filtered = React.useMemo(
    () => orders.filter((o) => matchesTab(o, activeTab)),
    [orders, activeTab]
  );

  async function copyTrackingNumber(resi: string) {
    try {
      await navigator.clipboard.writeText(resi);
      setCopiedTracking(resi);
      setTimeout(() => setCopiedTracking(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <section aria-label="Riwayat Pesanan">
      {/* Top Status Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter pesanan berdasarkan status"
        className="mb-6 flex items-center gap-6 overflow-x-auto border-b border-border"
      >
        {(
          [
            { key: "all" as const, label: `Semua Pesanan (${counts.all})` },
            {
              key: "pending" as const,
              label: `Menunggu Pembayaran (${counts.pending})`,
            },
            {
              key: "processing" as const,
              label: `Diproses (${counts.processing})`,
            },
            { key: "shipped" as const, label: `Dikirim (${counts.shipped})` },
            {
              key: "completed" as const,
              label: `Selesai & Kedaluwarsa (${counts.completed})`,
            },
          ] as const
        ).map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "-mb-px shrink-0 border-b-2 pb-4 text-sm tabular-nums transition-colors duration-150",
                selected
                  ? "border-primary font-semibold text-foreground"
                  : "border-transparent font-medium text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Stacked Order Cards (20px vertical gap) */}
      {filtered.length === 0 ? (
        <div className="rounded-[8px] border border-border bg-background-alt px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
            <Package className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-foreground">
            Belum ada pesanan di tab ini
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Jelajahi koleksi sneaker multi-brand terkurasi yang diverifikasi
            100% original di Jakarta.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-5 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase hover:bg-primary-hover"
          >
            <span>Belanja Sneaker</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {filtered.map((order) => {
            const statusUI = getStatusPresentation(order);
            const remainingSec =
              order.status === "PENDING" && order.paymentExpiresAt
                ? Math.max(
                    0,
                    Math.floor(
                      (new Date(order.paymentExpiresAt).getTime() - nowMs) /
                        1000
                    )
                  )
                : 0;
            const isReconcilingThis = reconcilingCodes.includes(
              order.orderCode
            );

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-[8px] border border-border bg-background"
              >
                {/* Top Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background-alt px-6 py-4">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-foreground tabular-nums">
                      {order.orderCode}
                    </span>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-muted-foreground">
                      {formatOrderDate(order.createdAt)}
                    </span>
                    {order.status === "PENDING" &&
                      order.paymentExpiresAt &&
                      remainingSec > 0 && (
                        <>
                          <span className="text-muted-foreground">·</span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                              remainingSec <= 180
                                ? "border-destructive/30 bg-[#FEF2F2] text-destructive"
                                : "border-badge-po-border bg-badge-po-bg text-badge-po-fg"
                            )}
                          >
                            <Clock
                              className="h-3 w-3 stroke-[1.75]"
                              aria-hidden="true"
                            />
                            <span>
                              Sisa {formatShortCountdown(remainingSec)}
                            </span>
                          </span>
                        </>
                      )}
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1 text-xs font-semibold",
                      statusUI.textClass
                    )}
                  >
                    <span
                      className={cn("h-1.5 w-1.5 rounded-full", statusUI.dotClass)}
                      aria-hidden="true"
                    />
                    {statusUI.label}
                  </span>
                </div>

                {/* Live Expiry Reconciling Banner */}
                {order.status === "PENDING" &&
                  (isReconcilingThis ||
                    (order.paymentExpiresAt && remainingSec <= 0)) && (
                    <div
                      role="status"
                      className="mx-6 mt-4 flex items-center gap-2 rounded-[4px] border border-badge-po-border bg-badge-po-bg px-4 py-2.5 text-xs font-medium text-badge-po-fg"
                    >
                      <Loader2
                        className="h-3.5 w-3.5 shrink-0 animate-spin"
                        aria-hidden="true"
                      />
                      <span>
                        Waktu pembayaran telah habis — memuat ulang status...
                      </span>
                    </div>
                  )}

                {/* Expired Notification Box */}
                {order.status === "EXPIRED" && (
                  <div className="mx-6 mt-4 flex items-start gap-2.5 rounded-[4px] border border-destructive/30 bg-[#FEF2F2] px-4 py-3 text-xs leading-relaxed text-destructive">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      Pembayaran telah kedaluwarsa karena melewati batas waktu.
                      Stok dan kuota voucher telah dikembalikan.
                    </span>
                  </div>
                )}

                {/* Order Items */}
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
                          <h2 className="truncate text-sm font-semibold leading-snug text-foreground">
                            {item.productName}
                          </h2>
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

                {/* Tracking Strip (when trackingNumber is present) */}
                {order.trackingNumber && (
                  <div className="mx-6 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-border bg-background-alt px-4 py-2.5">
                    <div className="flex items-center gap-2 text-sm text-foreground">
                      <Truck
                        className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">
                        {order.courier ?? "Kurir"} · Resi:{" "}
                        <strong className="font-semibold">
                          {order.trackingNumber}
                        </strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyTrackingNumber(order.trackingNumber as string)
                      }
                      className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary"
                    >
                      {copiedTracking === order.trackingNumber ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-badge-ready-fg" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 stroke-[1.5]" />
                          <span>Salin Resi</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Footer Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-6 py-4">
                  <p className="text-sm text-muted-foreground tabular-nums">
                    Total:{" "}
                    <span className="font-semibold text-foreground">
                      {formatIDR(order.totalAmount)}
                    </span>{" "}
                    ({formatPaymentNote(order)})
                  </p>

                  {order.status === "PENDING" ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/account/orders/${order.orderCode}`}
                        className="inline-flex h-10 items-center rounded-[4px] border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-primary"
                      >
                        Lihat Detail
                      </Link>
                      <Link
                        href={`/payment/${order.orderCode}`}
                        className="inline-flex h-10 items-center gap-1.5 rounded-[4px] bg-primary px-4 text-xs font-semibold tracking-[0.08em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
                      >
                        <span>Lanjutkan Pembayaran</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 stroke-[1.5]"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  ) : (
                    <Link
                      href={`/account/orders/${order.orderCode}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                    >
                      <span>Lihat Detail Pesanan</span>
                      <ArrowRight
                        className="h-4 w-4 stroke-[1.5]"
                        aria-hidden="true"
                      />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
