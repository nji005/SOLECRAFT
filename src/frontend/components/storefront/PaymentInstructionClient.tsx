"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Info,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { checkOrderPaymentStatusAction } from "@/app/actions/checkout.actions";
import {
  getPaymentMethodById,
  type SerializedPaymentOrder,
} from "@/shared/types/payment";
import { formatIDR } from "@/shared/utils/format-currency";
import { cn } from "@/frontend/lib/utils";
import { SneakerImage } from "./SneakerImage";

interface PaymentInstructionClientProps {
  initialOrder: SerializedPaymentOrder;
}

function getRemainingSeconds(expiresAtIso: string | null): number {
  if (!expiresAtIso) return 0;
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  return Math.max(0, Math.floor(diffMs / 1000));
}

function formatCountdown(totalSeconds: number, spaced = false): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const sep = spaced ? " : " : ":";
  return `${String(mins).padStart(2, "0")}${sep}${String(secs).padStart(2, "0")}`;
}

function formatWibDateTime(iso: string | null): string {
  if (!iso) return "-";
  return (
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    }).format(new Date(iso)) + " WIB"
  );
}

function isSafeRedirectLink(url: string | null): url is string {
  if (!url) return false;
  return /^(https?:\/\/|gojek:\/\/)/i.test(url.trim());
}

interface MidtransSnapEmbedApi {
  embed?: (
    token: string,
    options: {
      embedId: string;
      onSuccess?: () => void;
      onPending?: () => void;
      onError?: () => void;
      onClose?: () => void;
    }
  ) => void;
}

function getWindowSnapEmbed(): MidtransSnapEmbedApi | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { snap?: MidtransSnapEmbedApi }).snap;
}

function loadSnapScriptForEmbed(
  scriptUrl: string,
  clientKey: string
): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }

    if (getWindowSnapEmbed()?.embed) {
      resolve(true);
      return;
    }

    const existing = document.getElementById("midtrans-snap-embed-script");
    if (existing) {
      existing.remove();
    }

    const script = document.createElement("script");
    script.id = "midtrans-snap-embed-script";
    script.src = scriptUrl;
    script.setAttribute("data-client-key", clientKey);
    script.async = true;

    const timeoutId = window.setTimeout(() => resolve(false), 10000);
    script.onload = () => {
      window.clearTimeout(timeoutId);
      resolve(Boolean(getWindowSnapEmbed()?.embed));
    };
    script.onerror = () => {
      window.clearTimeout(timeoutId);
      resolve(false);
    };

    document.body.appendChild(script);
  });
}

export function PaymentInstructionClient({
  initialOrder,
}: PaymentInstructionClientProps) {
  const [order, setOrder] = React.useState<SerializedPaymentOrder>(initialOrder);
  const [remainingSeconds, setRemainingSeconds] = React.useState<number>(() =>
    getRemainingSeconds(initialOrder.paymentExpiresAt)
  );
  const [checkingStatus, setCheckingStatus] = React.useState(false);
  const [statusFeedback, setStatusFeedback] = React.useState<string | null>(
    null
  );
  const [copiedField, setCopiedField] = React.useState<string | null>(null);
  const [openAccordionIdx, setOpenAccordionIdx] = React.useState<number | null>(
    0
  );
  const [snapEmbedState, setSnapEmbedState] = React.useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");

  const expirySyncTriggeredRef = React.useRef(false);
  const embeddedTokenRef = React.useRef<string | null>(null);

  const paymentMeta = getPaymentMethodById(order.paymentMethod);
  const hasCoreInstructions = Boolean(
    order.vaNumber || order.billKey || order.qrCodeUrl
  );
  const useInlineSnapEmbed = Boolean(
    order.status === "PENDING" &&
      !hasCoreInstructions &&
      !order.isLocalSimulation &&
      order.snapToken
  );
  const isPaidFamily =
    order.status === "PAID" ||
    order.status === "PROCESSING" ||
    order.status === "SHIPPED" ||
    order.status === "DELIVERED";
  const isPending = order.status === "PENDING";
  const isExpired = order.status === "EXPIRED";
  const isCancelled = order.status === "CANCELLED";

  const runStatusCheck = React.useCallback(
    async (silent: boolean) => {
      if (!silent) {
        setCheckingStatus(true);
        setStatusFeedback(null);
      }

      const res = await checkOrderPaymentStatusAction(order.orderCode);

      if (!silent) {
        setCheckingStatus(false);
      }

      if (!res.ok || !res.order) {
        if (!silent) {
          setStatusFeedback(
            res.error ?? "Gagal memeriksa status pembayaran. Coba lagi sebentar."
          );
        }
        return;
      }

      setOrder(res.order);
      setRemainingSeconds(getRemainingSeconds(res.order.paymentExpiresAt));

      if (!silent) {
        if (res.order.status === "PENDING") {
          setStatusFeedback(
            "Pembayaran belum diterima. Jika Anda baru saja transfer, tunggu beberapa detik lalu cek ulang."
          );
        } else {
          setStatusFeedback(null);
        }
      }
    },
    [order.orderCode]
  );

  // Real-time 1-second countdown timer while PENDING
  React.useEffect(() => {
    if (!isPending || !order.paymentExpiresAt) return;

    const tick = () => {
      const next = getRemainingSeconds(order.paymentExpiresAt);
      setRemainingSeconds(next);

      if (next <= 0 && !expirySyncTriggeredRef.current) {
        expirySyncTriggeredRef.current = true;
        void runStatusCheck(true);
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [isPending, order.paymentExpiresAt, runStatusCheck]);

  // Silent auto-polling every 10 seconds while PENDING and browser tab is visible
  React.useEffect(() => {
    if (!isPending) return;

    const poller = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void runStatusCheck(true);
      }
    }, 10000);

    return () => window.clearInterval(poller);
  }, [isPending, runStatusCheck]);

  // Inline Snap Embed (zero popup) when Midtrans account uses Snap instead of Core API
  React.useEffect(() => {
    if (!useInlineSnapEmbed || !order.snapToken) return;
    if (embeddedTokenRef.current === order.snapToken) return;

    const scriptUrl = order.snapScriptUrl;
    const clientKey = order.snapClientKey;
    if (!scriptUrl || !clientKey) {
      setSnapEmbedState("error");
      return;
    }

    let cancelled = false;
    setSnapEmbedState("loading");

    void loadSnapScriptForEmbed(scriptUrl, clientKey).then((loaded) => {
      if (cancelled) return;
      const snapApi = getWindowSnapEmbed();
      const container = document.getElementById("midtrans-snap-embed");

      if (!loaded || !snapApi?.embed || !container) {
        setSnapEmbedState("error");
        return;
      }

      container.innerHTML = "";
      embeddedTokenRef.current = order.snapToken;

      try {
        snapApi.embed(order.snapToken!, {
          embedId: "midtrans-snap-embed",
          onSuccess: () => {
            void runStatusCheck(true);
          },
          onPending: () => {
            void runStatusCheck(true);
          },
          onError: () => {
            void runStatusCheck(true);
          },
        });
        setSnapEmbedState("ready");
      } catch {
        setSnapEmbedState("error");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    useInlineSnapEmbed,
    order.snapToken,
    order.snapScriptUrl,
    order.snapClientKey,
    runStatusCheck,
  ]);

  async function handleCopy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  const totalUnits = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const mobileChannelTag =
    order.paymentMethod === "qris" || order.paymentMethod === "gopay"
      ? "QRIS / E-Wallet · Otomatis"
      : "Transfer VA · Otomatis";

  return (
    <div>
      {/* Mobile 3-Step Payment Progress Bar (< lg) */}
      <nav
        aria-label="Tahap pembayaran"
        className="flex items-center justify-between gap-2 border-b border-border bg-background px-4 py-2.5 lg:hidden"
      >
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-badge-ready-bg text-badge-ready-fg"
            aria-hidden="true"
          >
            <Check className="h-2.5 w-2.5 stroke-[2.5]" />
          </span>
          <span className="text-[11px] font-medium text-badge-ready-fg">
            1. Checkout
          </span>
        </div>

        <span className="h-px flex-1 bg-border" aria-hidden="true" />

        <div className="flex shrink-0 items-center gap-1.5">
          {isPaidFamily ? (
            <span
              className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-badge-ready-bg text-badge-ready-fg"
              aria-hidden="true"
            >
              <Check className="h-2.5 w-2.5 stroke-[2.5]" />
            </span>
          ) : (
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                isExpired || isCancelled ? "bg-destructive" : "bg-primary"
              )}
              aria-hidden="true"
            />
          )}
          <span
            className={cn(
              "text-[11px]",
              isPaidFamily
                ? "font-medium text-badge-ready-fg"
                : "font-bold text-foreground"
            )}
          >
            2. Pembayaran
          </span>
        </div>

        <span className="h-px flex-1 bg-border" aria-hidden="true" />

        <div className="flex shrink-0 items-center gap-1.5">
          {isPaidFamily ? (
            <span
              className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-badge-ready-bg text-badge-ready-fg"
              aria-hidden="true"
            >
              <Check className="h-2.5 w-2.5 stroke-[2.5]" />
            </span>
          ) : (
            <span
              className="h-1.5 w-1.5 rounded-full bg-border"
              aria-hidden="true"
            />
          )}
          <span
            className={cn(
              "text-[11px]",
              isPaidFamily
                ? "font-bold text-badge-ready-fg"
                : "font-medium text-muted-foreground"
            )}
          >
            3. Selesai
          </span>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-[1520px] px-4 py-4 pb-10 lg:px-10 lg:py-8 xl:px-12">
        {/* Desktop Step Progress Indicator (lg: preserved) */}
        <nav
          aria-label="Tahapan pembayaran"
          className="mb-8 hidden border-b border-border pb-6 lg:block"
        >
          <ol className="flex items-center justify-center gap-4 text-sm">
            <li className="flex items-center gap-4 text-muted-foreground">
              <span>1. Keranjang</span>
              <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            </li>
            <li className="flex items-center gap-4 text-muted-foreground">
              <span>2. Pengiriman &amp; Metode Bayar</span>
              <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            </li>
            <li className="font-semibold text-foreground" aria-current="step">
              <span>3. Instruksi Pembayaran</span>
            </li>
          </ol>
        </nav>

        {/* 2-Column Clean Tokopedia-Style Layout on Desktop, Vertical Cards on Mobile */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-10">
          {/* Left Column (7 cols): Status & Payment Instructions */}
          <div className="flex flex-col gap-4 lg:col-span-7 lg:gap-6">
            {/* STATE A: EXPIRED */}
            {isExpired && (
              <section
                aria-live="assertive"
                className="rounded-[8px] border border-badge-deal-border bg-badge-deal-bg p-4 lg:p-7"
              >
                <div className="flex items-start gap-3 lg:gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-badge-deal-border bg-background text-destructive lg:h-11 lg:w-11">
                    <AlertCircle
                      className="h-5 w-5 stroke-[1.75]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-destructive uppercase tabular-nums">
                      Pembayaran Kedaluwarsa · {order.orderCode}
                    </p>
                    <h1 className="mt-1 font-display text-lg font-bold leading-snug text-foreground lg:text-2xl">
                      Batas Waktu Pembayaran Telah Berakhir
                    </h1>
                    <p className="mt-2 text-xs leading-relaxed text-destructive lg:mt-2.5 lg:text-sm">
                      Batas waktu pembayaran telah berakhir (Kedaluwarsa).
                      Pesanan ini otomatis dibatalkan, serta stok sepatu dan
                      kuota voucher Anda telah dikembalikan.
                    </p>

                    <div className="mt-3.5 rounded-[6px] border border-badge-deal-border bg-background px-3.5 py-2.5 text-xs text-muted-foreground tabular-nums lg:mt-4 lg:px-4 lg:py-3">
                      Batas akhir sebelumnya:{" "}
                      <strong className="font-semibold text-foreground">
                        {formatWibDateTime(order.paymentExpiresAt)}
                      </strong>
                    </div>

                    <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 lg:mt-6">
                      <Link
                        href="/products"
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover sm:min-h-[44px] sm:w-auto"
                      >
                        <ShoppingBag
                          className="h-4 w-4 stroke-[1.5]"
                          aria-hidden="true"
                        />
                        <span>Belanja Lagi</span>
                      </Link>
                      <Link
                        href="/account/orders"
                        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] border border-border bg-background px-5 text-xs font-semibold tracking-[0.08em] text-foreground uppercase transition-colors hover:border-primary sm:w-auto"
                      >
                        Lihat Daftar Pesanan
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* STATE B: CANCELLED */}
            {isCancelled && (
              <section
                aria-live="polite"
                className="rounded-[8px] border border-badge-deal-border bg-badge-deal-bg p-4 lg:p-7"
              >
                <div className="flex items-start gap-3 lg:gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-badge-deal-border bg-background text-destructive lg:h-11 lg:w-11">
                    <AlertCircle
                      className="h-5 w-5 stroke-[1.75]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-destructive uppercase tabular-nums">
                      Pesanan Dibatalkan · {order.orderCode}
                    </p>
                    <h1 className="mt-1 font-display text-lg font-bold leading-snug text-foreground lg:text-2xl">
                      Pesanan Ini Telah Dibatalkan
                    </h1>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground lg:text-sm">
                      Pesanan ini sudah dibatalkan sehingga instruksi pembayaran
                      tidak lagi berlaku. Stok sepatu dan kuota voucher telah
                      dikembalikan.
                    </p>
                    <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 lg:mt-6">
                      <Link
                        href="/products"
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase hover:bg-primary-hover sm:min-h-[44px] sm:w-auto"
                      >
                        <span>Belanja Lagi</span>
                      </Link>
                      <Link
                        href="/account/orders"
                        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] border border-border bg-background px-5 text-xs font-semibold tracking-[0.08em] text-foreground uppercase hover:border-primary sm:w-auto"
                      >
                        Lihat Daftar Pesanan
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* STATE C: PAID / PROCESSING / SHIPPED / DELIVERED */}
            {isPaidFamily && (
              <section
                aria-live="polite"
                className="rounded-[8px] border border-badge-ready-border bg-badge-ready-bg p-4 lg:p-7"
              >
                <div className="flex items-start gap-3 lg:gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-badge-ready-border bg-background text-badge-ready-fg lg:h-12 lg:w-12">
                    <CheckCircle2
                      className="h-5 w-5 stroke-[1.75] lg:h-6 lg:w-6"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-badge-ready-fg uppercase tabular-nums">
                      Terverifikasi Otomatis · {order.orderCode}
                    </p>
                    <h1 className="mt-1 font-display text-lg font-bold leading-snug text-foreground lg:text-2xl">
                      Pembayaran Berhasil Diterima!
                    </h1>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground lg:text-sm">
                      Terima kasih telah berbelanja di SoleCraft. Tim kami di
                      Jakarta sedang memproses inspeksi keaslian (Legit Check)
                      dan pengemasan double-box untuk pesanan Anda.
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-3 rounded-[6px] border border-border bg-background p-3.5 text-sm sm:grid-cols-2 lg:mt-5 lg:p-4">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Total Dibayar
                        </p>
                        <p className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums lg:text-lg">
                          {formatIDR(order.totalAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Metode Pembayaran
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-foreground">
                          {paymentMeta?.name ??
                            order.paymentBank ??
                            order.paymentType ??
                            "Midtrans"}
                        </p>
                        {order.paidAt && (
                          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                            {formatWibDateTime(order.paidAt)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 lg:mt-6">
                      <Link
                        href={`/account/orders/${order.orderCode}`}
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover sm:min-h-[44px] sm:w-auto"
                      >
                        <span>Lihat Detail Pesanan</span>
                        <ArrowRight
                          className="h-4 w-4 stroke-[1.5]"
                          aria-hidden="true"
                        />
                      </Link>
                      <Link
                        href="/products"
                        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] border border-border bg-background px-5 text-xs font-semibold tracking-[0.08em] text-foreground uppercase transition-colors hover:border-primary sm:w-auto"
                      >
                        Lanjut Belanja
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* STATE D: PENDING (ACTIVE PAYMENT INSTRUCTIONS) */}
            {isPending && (
              <>
                {/* Card 1: Header Status & Countdown */}
                <section
                  aria-label="Status dan batas waktu pembayaran"
                  className="rounded-[8px] border border-border bg-background p-4 lg:bg-background-alt lg:p-6"
                >
                  {/* Mobile Vertical Centered Countdown Layout (< lg) */}
                  <div className="flex flex-col gap-3 lg:hidden">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-badge-po-border bg-badge-po-bg px-2.5 py-1 text-[11px] font-semibold leading-none text-badge-po-fg">
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-badge-po-fg"
                          aria-hidden="true"
                        />
                        <span>Menunggu Pembayaran</span>
                      </span>
                    </div>

                    <h1 className="font-display text-lg font-bold leading-tight text-foreground">
                      Selesaikan Pembayaran Anda
                    </h1>

                    <div className="flex flex-col items-center gap-1 rounded-[6px] border border-border bg-background-alt p-3 text-center">
                      <span className="text-xs text-muted-foreground">
                        Sisa waktu pembayaran
                      </span>
                      <span
                        aria-live="polite"
                        className={cn(
                          "font-display text-[28px] font-bold leading-tight tabular-nums",
                          remainingSeconds <= 180
                            ? "text-destructive"
                            : "text-badge-po-fg"
                        )}
                      >
                        {formatCountdown(remainingSeconds, true)}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        Batas akhir: {formatWibDateTime(order.paymentExpiresAt)}
                      </span>
                    </div>

                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      Status dicek otomatis setiap 10 detik. Jika melewati batas
                      waktu, pesanan otomatis kedaluwarsa &amp; stok
                      dikembalikan.
                    </p>
                  </div>

                  {/* Desktop Horizontal Countdown Layout (lg: preserved) */}
                  <div className="hidden flex-wrap items-center justify-between gap-4 lg:flex">
                    <div>
                      <div className="inline-flex items-center gap-2 rounded-full border border-badge-po-border bg-badge-po-bg px-3 py-1 text-xs font-semibold text-badge-po-fg">
                        <span className="h-1.5 w-1.5 rounded-full bg-badge-po-fg" />
                        <span>Menunggu Pembayaran</span>
                      </div>
                      <h1 className="mt-3 font-display text-2xl font-bold text-foreground">
                        Selesaikan Pembayaran Anda
                      </h1>
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        Batas akhir pembayaran:{" "}
                        <strong className="font-semibold text-foreground">
                          {formatWibDateTime(order.paymentExpiresAt)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex flex-col items-end rounded-[6px] border border-border bg-background px-5 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        <Clock
                          className="h-3.5 w-3.5 stroke-[1.5] text-primary"
                          aria-hidden="true"
                        />
                        <span>Sisa Waktu</span>
                      </span>
                      <span
                        aria-live="polite"
                        className={cn(
                          "mt-1 font-display text-3xl font-bold tracking-tight tabular-nums",
                          remainingSeconds <= 180
                            ? "text-destructive"
                            : "text-primary"
                        )}
                      >
                        {formatCountdown(remainingSeconds, false)}
                      </span>
                    </div>
                  </div>

                  {order.isLocalSimulation && (
                    <div className="mt-3.5 flex items-start gap-2.5 rounded-[4px] border border-badge-po-border bg-badge-po-bg px-3.5 py-2.5 text-xs text-badge-po-fg lg:mt-4 lg:px-4 lg:py-3">
                      <Info
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <p>
                        <strong>Mode Simulasi Lokal:</strong>{" "}
                        <code>MIDTRANS_SERVER_KEY</code> belum disetel pada file{" "}
                        <code>.env</code>. Nomor/instruksi di bawah merupakan
                        pratinjau simulasi lokal dan tetap akan otomatis
                        kedaluwarsa setelah 15 menit.
                      </p>
                    </div>
                  )}
                </section>

                {/* Card 2: Main Payment Channel Credential Card */}
                <section
                  aria-label="Detail instruksi pembayaran"
                  className="overflow-hidden rounded-[8px] border border-border bg-background"
                >
                  {/* Method Header */}
                  <div className="flex items-center justify-between gap-2 border-b border-border bg-background px-4 py-3 lg:gap-4 lg:bg-background-alt lg:px-6 lg:py-4">
                    <div className="flex min-w-0 items-center gap-2.5 lg:gap-3">
                      <span className="flex h-7 min-w-10 shrink-0 items-center justify-center rounded-[4px] border border-border bg-surface px-2 text-[11px] font-bold tracking-wider text-foreground lg:h-9 lg:min-w-16 lg:px-2.5 lg:text-xs">
                        {paymentMeta?.badgeText ?? order.paymentBank ?? "PAY"}
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-semibold leading-tight text-foreground">
                          {paymentMeta?.name ??
                            order.paymentBank ??
                            "Metode Pembayaran"}
                        </h2>
                        <p className="mt-0.5 text-[11px] text-muted-foreground lg:hidden">
                          {mobileChannelTag}
                        </p>
                        <p className="hidden text-xs text-muted-foreground lg:block">
                          Kode Pesanan:{" "}
                          <span className="font-medium text-foreground tabular-nums">
                            {order.orderCode}
                          </span>
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-[4px] border border-border bg-background-alt px-2 py-1 font-mono text-[11px] text-muted-foreground tabular-nums lg:hidden">
                      {order.orderCode}
                    </span>
                  </div>

                  {/* Payment Credentials Body */}
                  <div className="space-y-4 p-4 lg:space-y-6 lg:p-6">
                    {/* Case 0: Inline Midtrans Snap Embed (when Core API returns 402 on account) */}
                    {useInlineSnapEmbed ? (
                      <div className="space-y-3 lg:space-y-4">
                        <div className="rounded-[6px] border border-border bg-background-alt p-3 lg:p-4">
                          <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
                            Selesaikan pembayaran{" "}
                            <strong className="text-foreground">
                              {paymentMeta?.name ??
                                order.paymentBank ??
                                "Midtrans"}
                            </strong>{" "}
                            langsung pada panel terenkripsi Midtrans di bawah
                            ini tanpa popup:
                          </p>

                          {snapEmbedState === "loading" && (
                            <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-[6px] border border-border bg-background text-xs text-muted-foreground lg:min-h-[260px]">
                              <Loader2
                                className="h-5 w-5 animate-spin text-primary"
                                aria-hidden="true"
                              />
                              <span>
                                Memuat kode pembayaran{" "}
                                {paymentMeta?.name ?? "Midtrans"}...
                              </span>
                            </div>
                          )}

                          <div
                            id="midtrans-snap-embed"
                            className={cn(
                              "w-full overflow-hidden rounded-[6px] bg-background [&>iframe]:!min-h-[540px] [&>iframe]:!w-full",
                              snapEmbedState === "loading" && "hidden"
                            )}
                          />

                          {snapEmbedState === "error" && (
                            <p className="mt-2 text-xs text-badge-po-fg">
                              Panel pembayaran tidak dapat dimuat di browser
                              ini. Gunakan tombol di bawah untuk membuka halaman
                              pembayaran Midtrans secara langsung.
                            </p>
                          )}
                        </div>

                        {isSafeRedirectLink(order.deeplinkUrl) && (
                          <div className="flex justify-end">
                            <a
                              href={order.deeplinkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[4px] border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary sm:w-auto lg:h-9 lg:min-h-0"
                            >
                              <span>Buka di Tab Midtrans</span>
                              <ExternalLink
                                className="h-3.5 w-3.5 stroke-[1.5]"
                                aria-hidden="true"
                              />
                            </a>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        {/* Case 1: Mandiri Bill Payment (Biller Code + Bill Key) */}
                        {order.paymentMethod === "mandiri_bill" && (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
                            <div className="rounded-[6px] border border-border bg-background-alt p-3.5 lg:p-4">
                              <p className="text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase lg:text-xs lg:font-medium lg:tracking-normal lg:normal-case">
                                Kode Perusahaan (Biller Code)
                              </p>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <p className="font-mono text-xl font-bold tracking-tight text-foreground tabular-nums lg:font-display lg:text-2xl lg:tracking-wider">
                                  {order.billerCode ?? "-"}
                                </p>
                                {order.billerCode && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopy("billerCode", order.billerCode!)
                                    }
                                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-semibold text-primary transition-colors hover:border-primary lg:h-8 lg:min-h-0 lg:text-foreground"
                                  >
                                    {copiedField === "billerCode" ? (
                                      <>
                                        <Check className="h-3.5 w-3.5 text-badge-ready-fg" />
                                        <span>Tersalin</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5 stroke-[1.5]" />
                                        <span>Salin</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="rounded-[6px] border border-border bg-background-alt p-3.5 lg:p-4">
                              <p className="text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase lg:text-xs lg:font-medium lg:tracking-normal lg:normal-case">
                                Kode Bayar (Bill Key)
                              </p>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <p className="break-all font-mono text-xl font-bold tracking-tight text-foreground tabular-nums lg:font-display lg:text-2xl lg:tracking-wider">
                                  {order.billKey ?? "-"}
                                </p>
                                {order.billKey && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopy("billKey", order.billKey!)
                                    }
                                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-semibold text-primary transition-colors hover:border-primary lg:h-8 lg:min-h-0 lg:text-foreground"
                                  >
                                    {copiedField === "billKey" ? (
                                      <>
                                        <Check className="h-3.5 w-3.5 text-badge-ready-fg" />
                                        <span>Tersalin</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5 stroke-[1.5]" />
                                        <span>Salin</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Case 2: Bank Virtual Account (BCA, BNI, BRI, Permata) */}
                        {order.paymentMethod !== "mandiri_bill" &&
                          order.paymentMethod !== "qris" &&
                          order.paymentMethod !== "gopay" && (
                            <div className="lg:rounded-[6px] lg:border lg:border-border lg:bg-background-alt lg:p-5">
                              <p className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase lg:text-xs lg:font-medium lg:tracking-normal lg:normal-case">
                                <span className="lg:hidden">
                                  Nomor Virtual Account
                                </span>
                                <span className="hidden lg:inline">
                                  Nomor Virtual Account (
                                  {order.paymentBank ?? "Bank"})
                                </span>
                              </p>
                              <div className="mt-1.5 flex items-center justify-between gap-2 lg:mt-2 lg:flex-wrap lg:gap-4">
                                <p className="min-w-0 break-all font-mono text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl lg:font-display lg:text-3xl lg:tracking-[0.06em]">
                                  {order.vaNumber ?? "Sedang disiapkan..."}
                                </p>
                                {order.vaNumber && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopy("vaNumber", order.vaNumber!)
                                    }
                                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-semibold text-primary transition-colors hover:border-primary lg:h-9 lg:min-h-0 lg:px-4 lg:text-foreground"
                                  >
                                    {copiedField === "vaNumber" ? (
                                      <>
                                        <Check className="h-3.5 w-3.5 text-badge-ready-fg" />
                                        <span>Tersalin</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5 stroke-[1.5]" />
                                        <span>Salin</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                        {/* Case 3: QRIS / GoPay */}
                        {(order.paymentMethod === "qris" ||
                          order.paymentMethod === "gopay") && (
                          <div className="flex flex-col items-center rounded-[6px] border border-border bg-background-alt px-4 py-5 text-center lg:px-6 lg:py-7">
                            {order.qrCodeUrl ? (
                              <div className="rounded-[8px] border border-border bg-background p-3 lg:p-4">
                                <Image
                                  src={order.qrCodeUrl}
                                  alt={`QR Code pembayaran ${paymentMeta?.name ?? "QRIS"}`}
                                  width={240}
                                  height={240}
                                  unoptimized
                                  className="h-52 w-52 object-contain sm:h-60 sm:w-60"
                                />
                              </div>
                            ) : (
                              <div className="flex h-48 w-48 flex-col items-center justify-center rounded-[8px] border border-dashed border-border bg-surface p-4 text-muted-foreground sm:h-56 sm:w-56 lg:p-5">
                                <QrCode
                                  className="h-11 w-11 stroke-[1.25] text-primary lg:h-12 lg:w-12"
                                  aria-hidden="true"
                                />
                                <p className="mt-3 text-xs font-medium text-foreground">
                                  QR Code Simulasi Lokal
                                </p>
                                <p className="mt-1 text-[11px] leading-relaxed">
                                  Isi MIDTRANS_SERVER_KEY di .env untuk memuat
                                  QR Midtrans aktif.
                                </p>
                              </div>
                            )}

                            <p className="mt-3.5 max-w-md text-xs leading-relaxed text-muted-foreground lg:mt-4">
                              Scan kode QR di atas menggunakan aplikasi{" "}
                              {order.paymentMethod === "gopay"
                                ? "GoPay / Gojek"
                                : "E-Wallet (GoPay, OVO, DANA, ShopeePay) atau Mobile Banking"}
                              . Pembayaran diverifikasi otomatis.
                            </p>

                            <div className="mt-4 flex w-full flex-col items-stretch justify-center gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center lg:mt-5 lg:gap-3">
                              {isSafeRedirectLink(order.deeplinkUrl) && (
                                <a
                                  href={order.deeplinkUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] bg-primary px-5 text-xs font-semibold tracking-[0.08em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover lg:h-10 lg:min-h-0"
                                >
                                  <span>Buka Aplikasi GoPay</span>
                                  <ExternalLink
                                    className="h-3.5 w-3.5 stroke-[1.5]"
                                    aria-hidden="true"
                                  />
                                </a>
                              )}

                              {order.qrCodeUrl && (
                                <a
                                  href={order.qrCodeUrl}
                                  download={`SoleCraft-QR-${order.orderCode}.png`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary lg:h-10 lg:min-h-0"
                                >
                                  <Download
                                    className="h-3.5 w-3.5 stroke-[1.5]"
                                    aria-hidden="true"
                                  />
                                  <span>Unduh QR</span>
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {/* Total Tagihan Row + Copy Nominal */}
                    <div className="flex items-center justify-between gap-2 border-t border-border pt-4 lg:flex-wrap lg:gap-4 lg:pt-5">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase lg:text-xs lg:font-medium lg:tracking-normal lg:normal-case">
                          Total Tagihan
                        </p>
                        <p className="mt-1 font-display text-xl font-bold text-foreground tabular-nums lg:text-2xl">
                          {formatIDR(order.totalAmount)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy("amount", String(order.totalAmount))
                        }
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-semibold text-primary transition-colors hover:border-primary lg:h-9 lg:min-h-0 lg:bg-background-alt lg:px-4 lg:text-foreground"
                      >
                        {copiedField === "amount" ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-badge-ready-fg" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 stroke-[1.5]" />
                            <span>Salin Nominal</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Status Feedback Notice */}
                    {statusFeedback && (
                      <div
                        role="status"
                        className="flex items-start gap-2.5 rounded-[4px] border border-border bg-surface px-3.5 py-2.5 text-xs text-foreground lg:px-4 lg:py-3"
                      >
                        <Info
                          className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>{statusFeedback}</span>
                      </div>
                    )}

                    {/* Desktop Actions: Cek Status Pembayaran + Lihat Daftar Pesanan (lg: preserved) */}
                    <div className="hidden flex-wrap items-center gap-3 pt-1 lg:flex">
                      <button
                        type="button"
                        disabled={checkingStatus}
                        onClick={() => void runStatusCheck(false)}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.08em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover disabled:opacity-60"
                      >
                        {checkingStatus ? (
                          <>
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Memeriksa Status...</span>
                          </>
                        ) : (
                          <>
                            <RefreshCw
                              className="h-4 w-4 stroke-[1.5]"
                              aria-hidden="true"
                            />
                            <span>Cek Status Pembayaran</span>
                          </>
                        )}
                      </button>

                      <Link
                        href="/account/orders"
                        className="inline-flex h-11 items-center justify-center rounded-[4px] border border-border bg-background px-5 text-xs font-semibold tracking-[0.08em] text-foreground uppercase transition-colors hover:border-primary"
                      >
                        Lihat Daftar Pesanan
                      </Link>
                    </div>

                    <p className="hidden text-[11px] text-muted-foreground lg:block">
                      Halaman ini mengecek status pembayaran secara otomatis
                      setiap 10 detik. Anda tidak perlu mengirim bukti transfer
                      secara manual.
                    </p>
                  </div>
                </section>

                {/* Mobile Primary Action Stack (< lg) */}
                <section
                  aria-label="Aksi status pembayaran"
                  className="flex flex-col gap-2.5 lg:hidden"
                >
                  <button
                    type="button"
                    disabled={checkingStatus}
                    onClick={() => void runStatusCheck(false)}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60"
                  >
                    {checkingStatus ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Memeriksa Status...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw
                          className="h-4 w-4 stroke-[1.75]"
                          aria-hidden="true"
                        />
                        <span>Cek Status Pembayaran</span>
                      </>
                    )}
                  </button>

                  <Link
                    href="/account/orders"
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] border border-border bg-background px-5 text-[13px] font-medium text-foreground transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Lihat Daftar Pesanan
                  </Link>
                </section>

                {/* Card 3: Accordion Panduan Cara Bayar */}
                {paymentMeta && paymentMeta.instructions.length > 0 && (
                  <section
                    aria-label="Panduan cara pembayaran"
                    className="overflow-hidden rounded-[8px] border border-border bg-background"
                  >
                    <div className="border-b border-border bg-background px-4 py-3.5 lg:bg-background-alt lg:px-6 lg:py-4">
                      <h2 className="font-display text-[15px] font-semibold text-foreground lg:text-base">
                        Panduan Cara Pembayaran{" "}
                        <span className="hidden lg:inline">
                          ({paymentMeta.name})
                        </span>
                      </h2>
                    </div>

                    <div className="divide-y divide-border">
                      {paymentMeta.instructions.map((channel, idx) => {
                        const isOpen = openAccordionIdx === idx;
                        return (
                          <div key={channel.title}>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenAccordionIdx(isOpen ? null : idx)
                              }
                              aria-expanded={isOpen}
                              className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] font-semibold text-foreground transition-colors hover:bg-background-alt lg:gap-4 lg:px-6 lg:py-4 lg:text-sm"
                            >
                              <span>{channel.title}</span>
                              <ChevronDown
                                className={cn(
                                  "h-4 w-4 shrink-0 stroke-[1.5] text-muted-foreground transition-transform duration-150",
                                  isOpen && "rotate-180"
                                )}
                                aria-hidden="true"
                              />
                            </button>

                            {isOpen && (
                              <ol className="list-decimal space-y-1.5 border-t border-border bg-background-alt/60 px-8 py-3 text-xs leading-relaxed text-muted-foreground lg:space-y-2 lg:px-10 lg:py-4 lg:text-sm">
                                {channel.steps.map((step, sIdx) => (
                                  <li key={sIdx}>{step}</li>
                                ))}
                              </ol>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>

          {/* Right Column (5 cols): Sticky Order Summary (Desktop) / Compact Order Summary Card (Mobile) */}
          <aside
            aria-label="Ringkasan pesanan"
            className="lg:sticky lg:top-24 lg:col-span-5"
          >
            <div className="rounded-[8px] border border-border bg-background p-4 lg:bg-background-alt lg:p-7">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3 lg:pb-4">
                <h2 className="font-display text-sm font-semibold text-foreground lg:text-lg">
                  Ringkasan Pesanan ({totalUnits} pasang)
                </h2>
                <span className="hidden text-xs font-semibold text-muted-foreground tabular-nums lg:inline">
                  {order.orderCode}
                </span>
              </div>

              <ul className="divide-y divide-border">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 py-3 lg:items-start lg:gap-4 lg:py-4"
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[6px] border border-border bg-surface lg:h-16 lg:w-16 lg:rounded-[8px]">
                      <SneakerImage
                        src={item.imageUrl}
                        alt={item.productName}
                        sku={item.sku}
                        sizes="64px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold leading-snug text-foreground lg:whitespace-normal lg:text-sm">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums lg:hidden">
                        EU {item.sizeEu} ·{" "}
                        {item.availabilityType === "READY_STOCK"
                          ? "Ready Stock"
                          : "Pre-Order"}{" "}
                        · Qty {item.quantity}
                      </p>
                      <p className="mt-0.5 hidden text-xs text-muted-foreground tabular-nums lg:block">
                        SKU: {item.sku} · EU {item.sizeEu} · Jumlah{" "}
                        {item.quantity}
                      </p>
                      <span
                        className={cn(
                          "mt-1 hidden items-center gap-1 text-[11px] font-medium lg:inline-flex",
                          item.availabilityType === "READY_STOCK"
                            ? "text-badge-ready-fg"
                            : "text-badge-po-fg"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            item.availabilityType === "READY_STOCK"
                              ? "bg-badge-ready-fg"
                              : "bg-badge-po-fg"
                          )}
                        />
                        {item.availabilityType === "READY_STOCK"
                          ? "Ready Stock"
                          : "Pre-Order (Est. 7–14 Hari)"}
                      </span>
                    </div>
                    <p className="shrink-0 text-xs font-bold text-foreground tabular-nums lg:text-sm lg:font-semibold">
                      {formatIDR(item.unitPrice * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col gap-1.5 border-t border-border py-3 text-xs lg:gap-2 lg:py-4 lg:text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium text-foreground tabular-nums">
                    {formatIDR(order.subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-muted-foreground">
                    Ongkir ({order.courier ?? "Berasuransi"})
                  </span>
                  <span
                    className={cn(
                      "shrink-0 font-medium tabular-nums",
                      order.shippingCost === 0
                        ? "text-badge-ready-fg"
                        : "text-foreground"
                    )}
                  >
                    {order.shippingCost === 0
                      ? "GRATIS"
                      : formatIDR(order.shippingCost)}
                  </span>
                </div>

                {order.discountAmount > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-badge-ready-fg lg:text-muted-foreground">
                      Diskon{" "}
                      {order.voucherCode ? `(${order.voucherCode})` : "Voucher"}
                    </span>
                    <span className="shrink-0 font-medium text-badge-ready-fg tabular-nums">
                      -{formatIDR(order.discountAmount)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-baseline justify-between border-t border-border pt-3 lg:pt-4">
                <span className="text-xs font-semibold text-foreground lg:text-base">
                  Total Pembayaran
                </span>
                <span className="font-display text-sm font-bold text-foreground tabular-nums lg:text-xl">
                  {formatIDR(order.totalAmount)}
                </span>
              </div>

              <div className="mt-3.5 flex items-center justify-center gap-1.5 border-t border-border pt-3 text-[11px] text-muted-foreground lg:mt-5 lg:pt-4 lg:text-xs">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 stroke-[1.5] text-badge-ready-fg"
                  aria-hidden="true"
                />
                <span>
                  Jaminan 100% Authentic · Pembayaran Terenkripsi Midtrans
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
