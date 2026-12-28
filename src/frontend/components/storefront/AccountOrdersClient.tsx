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
  mobilePillClass: string;
} {
  const hasPo = order.items.some((i) => i.availabilityType === "PRE_ORDER");
  switch (order.status) {
    case "PENDING":
      return {
        label: "Menunggu Pembayaran",
        textClass: "text-badge-po-fg",
        dotClass: "bg-badge-po-fg",
        mobilePillClass:
          "border-badge-po-border bg-badge-po-bg text-badge-po-fg",
      };
    case "PAID":
    case "PROCESSING":
      return {
        label: hasPo ? "Diproses (Pre-Order)" : "Diproses",
        textClass: "text-primary",
        dotClass: "bg-primary",
        mobilePillClass: "border-border bg-surface text-primary",
      };
    case "SHIPPED":
      return {
        label: "Dikirim",
        textClass: "text-badge-ready-fg",
        dotClass: "bg-badge-ready-fg",
        mobilePillClass:
          "border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg",
      };
    case "DELIVERED":
      return {
        label: "Selesai Diterima",
        textClass: "text-badge-ready-fg",
        dotClass: "bg-badge-ready-fg",
        mobilePillClass:
          "border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg",
      };
    case "EXPIRED":
      return {
        label: "Kedaluwarsa",
        textClass: "text-destructive",
        dotClass: "bg-destructive",
        mobilePillClass:
          "border-badge-deal-border bg-badge-deal-bg text-destructive",
      };
    case "CANCELLED":
      return {
        label: "Dibatalkan",
        textClass: "text-destructive",
        dotClass: "bg-destructive",
        mobilePillClass:
          "border-badge-deal-border bg-badge-deal-bg text-destructive",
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

function formatShortPaymentChannel(order: SerializedOrder): string {
  const methodMeta = getPaymentMethodById(order.paymentMethod);
  if (methodMeta) return methodMeta.name;
  if (order.paymentBank) return order.paymentBank;
  return "Midtrans";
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
      {/* Top Status Filter Tabs (Flush horizontal bar on mobile / inline on desktop) */}
      <div className="-mx-4 -mt-4 mb-4 border-b border-border bg-background-alt px-4 lg:mx-0 lg:mt-0 lg:mb-6 lg:bg-transparent lg:px-0">
        <div
          role="tablist"
          aria-label="Filter pesanan berdasarkan status"
          className="no-scrollbar flex items-center gap-5 overflow-x-auto lg:gap-6"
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
                  "-mb-px min-h-[44px] shrink-0 whitespace-nowrap border-b-2 text-xs tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-0 lg:pb-4 lg:text-sm",
                  selected
                    ? "border-primary font-bold text-foreground lg:font-semibold"
                    : "border-transparent font-medium text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stacked Order Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-[8px] border border-border bg-background px-6 py-12 text-center lg:bg-background-alt lg:py-16">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background-alt text-muted-foreground lg:bg-background">
            <Package className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-base font-semibold text-foreground lg:text-lg">
            Belum ada pesanan di tab ini
          </h2>
          <p className="mt-1.5 text-xs text-muted-foreground lg:text-sm">
            Jelajahi koleksi sneaker multi-brand terkurasi yang diverifikasi
            100% original di Jakarta.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-primary px-5 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase hover:bg-primary-hover lg:h-10 lg:min-h-0"
          >
            <span>Belanja Sneaker</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5 lg:gap-5">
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
                {/* Mobile Card Header (< lg) */}
                <div className="flex items-start justify-between gap-2 border-b border-border px-3.5 py-3 lg:hidden">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-bold text-foreground tabular-nums">
                      {order.orderCode}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                      {formatOrderDate(order.createdAt)}
                    </p>
                  </div>

                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none",
                      statusUI.mobilePillClass
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        statusUI.dotClass
                      )}
                      aria-hidden="true"
                    />
                    <span>{statusUI.label}</span>
                  </span>
                </div>

                {/* Desktop Top Header Bar (lg: preserved) */}
                <div className="hidden flex-wrap items-center justify-between gap-3 border-b border-border bg-background-alt px-6 py-4 lg:flex">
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
                                ? "border-badge-deal-border bg-badge-deal-bg text-destructive"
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
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        statusUI.dotClass
                      )}
                      aria-hidden="true"
                    />
                    {statusUI.label}
                  </span>
                </div>

                {/* Mobile Live Countdown Strip for PENDING (< lg) */}
                {order.status === "PENDING" &&
                  order.paymentExpiresAt &&
                  remainingSec > 0 && (
                    <div
                      className={cn(
                        "mx-3.5 mt-2.5 flex items-center gap-2 rounded-[4px] border px-2.5 py-2 lg:hidden",
                        remainingSec <= 180
                          ? "border-badge-deal-border bg-badge-deal-bg text-destructive"
                          : "border-badge-po-border bg-badge-po-bg/50 text-badge-po-fg"
                      )}
                    >
                      <Clock
                        className="h-3.5 w-3.5 shrink-0 stroke-[1.75]"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium leading-snug tabular-nums">
                        Selesaikan dalam {formatShortCountdown(remainingSec)} ·{" "}
                        {formatShortPaymentChannel(order)}
                      </span>
                    </div>
                  )}

                {/* Live Expiry Reconciling Banner */}
                {order.status === "PENDING" &&
                  (isReconcilingThis ||
                    (order.paymentExpiresAt && remainingSec <= 0)) && (
                    <div
                      role="status"
                      className="mx-3.5 mt-2.5 flex items-center gap-2 rounded-[4px] border border-badge-po-border bg-badge-po-bg px-3 py-2 text-xs font-medium text-badge-po-fg lg:mx-6 lg:mt-4 lg:px-4 lg:py-2.5"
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
                  <div className="mx-3.5 mt-2.5 flex items-start gap-2 rounded-[6px] border border-badge-deal-border bg-badge-deal-bg p-2.5 text-xs leading-snug text-destructive lg:mx-6 lg:mt-4 lg:rounded-[4px] lg:px-4 lg:py-3 lg:leading-relaxed">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      Pembayaran telah kedaluwarsa karena melewati batas waktu.
                      Stok sepatu dan kuota voucher telah dikembalikan otomatis.
                    </span>
                  </div>
                )}

                {/* Order Items */}
                <div className="divide-y divide-border px-3.5 lg:px-6">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3 lg:gap-4 lg:py-5"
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
                          <h2 className="truncate text-[13px] font-semibold leading-snug text-foreground lg:text-sm">
                            {item.productName}
                          </h2>
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground tabular-nums lg:hidden">
                            {item.sku} · EU {item.sizeEu} ·{" "}
                            {item.availabilityType === "READY_STOCK"
                              ? "Ready Stock"
                              : "Pre-Order"}{" "}
                            · Qty {item.quantity}
                          </p>
                          <p className="mt-1 hidden text-xs text-muted-foreground tabular-nums lg:block">
                            SKU: {item.sku} · EU {item.sizeEu} ·{" "}
                            {item.availabilityType === "READY_STOCK"
                              ? "Ready Stock"
                              : "Pre-Order (Est. 7–14 Hari)"}{" "}
                            · Jumlah {item.quantity}
                          </p>
                          <p className="mt-1 text-[13px] font-bold text-foreground tabular-nums lg:hidden">
                            {formatIDR(item.unitPrice * item.quantity)}
                          </p>
                        </div>
                      </div>
                      <p className="hidden shrink-0 text-sm font-semibold text-foreground tabular-nums lg:block">
                        {formatIDR(item.unitPrice * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Tracking Strip (when trackingNumber is present) */}
                {order.trackingNumber && (
                  <div className="mx-3.5 mb-3 flex items-center justify-between gap-2 rounded-[4px] border border-border bg-background-alt px-2.5 py-1 lg:mx-6 lg:mb-5 lg:flex-wrap lg:gap-3 lg:px-4 lg:py-2.5">
                    <div className="flex min-w-0 items-center gap-2 text-xs text-foreground lg:text-sm">
                      <Truck
                        className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
                        aria-hidden="true"
                      />
                      <span className="truncate font-mono font-medium tabular-nums lg:font-sans lg:font-normal">
                        {order.courier ?? "Kurir"} ·{" "}
                        <span className="hidden lg:inline">Resi: </span>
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
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 px-2 text-xs font-semibold text-primary transition-colors hover:text-primary-hover lg:min-h-0 lg:rounded-[4px] lg:border lg:border-border lg:bg-background lg:px-2.5 lg:py-1 lg:font-medium lg:text-foreground lg:hover:border-primary"
                    >
                      {copiedTracking === order.trackingNumber ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-badge-ready-fg" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy
                            className="hidden h-3.5 w-3.5 stroke-[1.5] lg:block"
                            aria-hidden="true"
                          />
                          <span>Salin Resi</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Mobile Card Footer (< lg) */}
                <div className="flex flex-col gap-2.5 border-t border-border p-3.5 pt-3 lg:hidden">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      Total Pesanan
                    </span>
                    <span className="text-[13px] font-bold text-foreground tabular-nums">
                      Total: {formatIDR(order.totalAmount)}
                    </span>
                  </div>

                  {order.status === "PENDING" ? (
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/account/orders/${order.orderCode}`}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:border-primary"
                      >
                        Detail
                      </Link>
                      <Link
                        href={`/payment/${order.orderCode}`}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                      >
                        <span>Lanjutkan Pembayaran</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 stroke-[1.75]"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  ) : order.status === "EXPIRED" ||
                    order.status === "CANCELLED" ? (
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/account/orders/${order.orderCode}`}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[4px] border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-primary"
                      >
                        Lihat Detail
                      </Link>
                      <Link
                        href="/products"
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[4px] border border-primary bg-background px-3 text-xs font-semibold text-primary transition-colors hover:bg-background-alt"
                      >
                        Beli Lagi
                      </Link>
                    </div>
                  ) : (
                    <Link
                      href={`/account/orders/${order.orderCode}`}
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:border-primary"
                    >
                      Lihat Detail Pesanan
                    </Link>
                  )}
                </div>

                {/* Desktop Footer Bar (lg: preserved) */}
                <div className="hidden flex-wrap items-center justify-between gap-4 border-t border-border px-6 py-4 lg:flex">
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
