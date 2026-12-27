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

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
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

  return (
    <div className="mx-auto w-full max-w-[1520px] px-6 py-8 lg:px-10 xl:px-12">
      {/* Step Progress Indicator */}
      <nav
        aria-label="Tahapan pembayaran"
        className="mb-8 border-b border-border pb-6"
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
          <li
            className="font-semibold text-foreground"
            aria-current="step"
          >
            <span>3. Instruksi Pembayaran</span>
          </li>
        </ol>
      </nav>

      {/* 2-Column Clean Tokopedia-Style Layout */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left Column (7 cols): Status & Payment Instructions */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          {/* STATE A: EXPIRED */}
          {isExpired && (
            <section
              aria-live="assertive"
              className="rounded-[8px] border border-destructive/30 bg-[#FEF2F2] p-7"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-destructive/30 bg-background text-destructive">
                  <AlertCircle className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-destructive uppercase">
                    Pembayaran Kedaluwarsa · {order.orderCode}
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
                    Batas Waktu Pembayaran Telah Berakhir
                  </h1>
                  <p className="mt-2.5 text-sm leading-relaxed text-destructive">
                    Batas waktu pembayaran telah berakhir (Kedaluwarsa). Pesanan
                    ini otomatis dibatalkan, serta stok sepatu dan kuota voucher
                    Anda telah dikembalikan.
                  </p>

                  <div className="mt-4 rounded-[6px] border border-destructive/20 bg-background px-4 py-3 text-xs text-muted-foreground tabular-nums">
                    Batas akhir sebelumnya:{" "}
                    <strong className="font-semibold text-foreground">
                      {formatWibDateTime(order.paymentExpiresAt)}
                    </strong>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      href="/products"
                      className="inline-flex h-11 items-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
                    >
                      <ShoppingBag className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                      <span>Belanja Lagi</span>
                    </Link>
                    <Link
                      href="/account/orders"
                      className="inline-flex h-11 items-center rounded-[4px] border border-border bg-background px-5 text-xs font-semibold tracking-[0.08em] text-foreground uppercase transition-colors hover:border-primary"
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
              className="rounded-[8px] border border-destructive/30 bg-[#FEF2F2] p-7"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-destructive/30 bg-background text-destructive">
                  <AlertCircle className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-destructive uppercase">
                    Pesanan Dibatalkan · {order.orderCode}
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
                    Pesanan Ini Telah Dibatalkan
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Pesanan ini sudah dibatalkan sehingga instruksi pembayaran
                    tidak lagi berlaku. Stok sepatu dan kuota voucher telah
                    dikembalikan.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      href="/products"
                      className="inline-flex h-11 items-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase hover:bg-primary-hover"
                    >
                      <span>Belanja Lagi</span>
                    </Link>
                    <Link
                      href="/account/orders"
                      className="inline-flex h-11 items-center rounded-[4px] border border-border bg-background px-5 text-xs font-semibold tracking-[0.08em] text-foreground uppercase hover:border-primary"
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
              className="rounded-[8px] border border-badge-ready-border bg-badge-ready-bg p-7"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-badge-ready-border bg-background text-badge-ready-fg">
                  <CheckCircle2 className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-badge-ready-fg uppercase">
                    Terverifikasi Otomatis · {order.orderCode}
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
                    Pembayaran Berhasil Diterima!
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Terima kasih telah berbelanja di SoleCraft. Tim kami di
                    Jakarta sedang memproses inspeksi keaslian (Legit Check) dan
                    pengemasan double-box untuk pesanan Anda.
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-3 rounded-[6px] border border-border bg-background p-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Total Dibayar
                      </p>
                      <p className="mt-0.5 font-display text-lg font-bold text-foreground tabular-nums">
                        {formatIDR(order.totalAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Metode Pembayaran
                      </p>
                      <p className="mt-0.5 font-semibold text-foreground">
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

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      href={`/account/orders/${order.orderCode}`}
                      className="inline-flex h-11 items-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
                    >
                      <span>Lihat Detail Pesanan</span>
                      <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/products"
                      className="inline-flex h-11 items-center rounded-[4px] border border-border bg-background px-5 text-xs font-semibold tracking-[0.08em] text-foreground uppercase transition-colors hover:border-primary"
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
              {/* Header Status & Countdown Card */}
              <section className="rounded-[8px] border border-border bg-background-alt p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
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
                      {formatCountdown(remainingSeconds)}
                    </span>
                  </div>
                </div>

                {order.isLocalSimulation && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-[4px] border border-badge-po-border bg-badge-po-bg px-4 py-3 text-xs text-badge-po-fg">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p>
                      <strong>Mode Simulasi Lokal:</strong>{" "}
                      <code>MIDTRANS_SERVER_KEY</code> belum disetel pada file{" "}
                      <code>.env</code>. Nomor/instruksi di bawah merupakan
                      pratinjau simulasi lokal dan tetap akan otomatis kedaluwarsa
                      setelah 15 menit.
                    </p>
                  </div>
                )}
              </section>

              {/* Main Payment Channel Card */}
              <section className="overflow-hidden rounded-[8px] border border-border bg-background">
                {/* Method Header */}
                <div className="flex items-center justify-between gap-4 border-b border-border bg-background-alt px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 min-w-16 items-center justify-center rounded-[4px] border border-border bg-surface px-2.5 text-xs font-bold tracking-wider text-foreground">
                      {paymentMeta?.badgeText ?? order.paymentBank ?? "PAY"}
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        {paymentMeta?.name ??
                          order.paymentBank ??
                          "Metode Pembayaran"}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Kode Pesanan:{" "}
                        <span className="font-medium text-foreground tabular-nums">
                          {order.orderCode}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Payment Credentials Body */}
                <div className="space-y-6 p-6">
                  {/* Case 0: Inline Midtrans Snap Embed (when Core API returns 402 on account) */}
                  {useInlineSnapEmbed ? (
                    <div className="space-y-4">
                      <div className="rounded-[6px] border border-border bg-background-alt p-4">
                        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
                          Selesaikan pembayaran{" "}
                          <strong className="text-foreground">
                            {paymentMeta?.name ?? order.paymentBank ?? "Midtrans"}
                          </strong>{" "}
                          langsung pada panel terenkripsi Midtrans di bawah ini
                          tanpa popup:
                        </p>

                        {snapEmbedState === "loading" && (
                          <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 rounded-[6px] border border-border bg-background text-xs text-muted-foreground">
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
                            Panel pembayaran tidak dapat dimuat di browser ini.
                            Gunakan tombol di bawah untuk membuka halaman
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
                            className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary"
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
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-[6px] border border-border bg-background-alt p-4">
                        <p className="text-xs font-medium text-muted-foreground">
                          Kode Perusahaan (Biller Code)
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="font-display text-2xl font-bold tracking-wider text-foreground tabular-nums">
                            {order.billerCode ?? "-"}
                          </p>
                          {order.billerCode && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy("billerCode", order.billerCode!)
                              }
                              className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary"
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

                      <div className="rounded-[6px] border border-border bg-background-alt p-4">
                        <p className="text-xs font-medium text-muted-foreground">
                          Kode Bayar (Bill Key)
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="font-display text-2xl font-bold tracking-wider text-foreground tabular-nums">
                            {order.billKey ?? "-"}
                          </p>
                          {order.billKey && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy("billKey", order.billKey!)
                              }
                              className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary"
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
                      <div className="rounded-[6px] border border-border bg-background-alt p-5">
                        <p className="text-xs font-medium text-muted-foreground">
                          Nomor Virtual Account ({order.paymentBank ?? "Bank"})
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
                          <p className="font-display text-2xl font-bold tracking-[0.06em] text-foreground tabular-nums sm:text-3xl">
                            {order.vaNumber ?? "Sedang disiapkan..."}
                          </p>
                          {order.vaNumber && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy("vaNumber", order.vaNumber!)
                              }
                              className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary"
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
                    <div className="flex flex-col items-center rounded-[6px] border border-border bg-background-alt px-6 py-7 text-center">
                      {order.qrCodeUrl ? (
                        <div className="rounded-[8px] border border-border bg-background p-4">
                          <Image
                            src={order.qrCodeUrl}
                            alt={`QR Code pembayaran ${paymentMeta?.name ?? "QRIS"}`}
                            width={240}
                            height={240}
                            unoptimized
                            className="h-60 w-60 object-contain"
                          />
                        </div>
                      ) : (
                        <div className="flex h-56 w-56 flex-col items-center justify-center rounded-[8px] border border-dashed border-border bg-surface p-5 text-muted-foreground">
                          <QrCode
                            className="h-12 w-12 stroke-[1.25] text-primary"
                            aria-hidden="true"
                          />
                          <p className="mt-3 text-xs font-medium text-foreground">
                            QR Code Simulasi Lokal
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed">
                            Isi MIDTRANS_SERVER_KEY di .env untuk memuat QR
                            Midtrans aktif.
                          </p>
                        </div>
                      )}

                      <p className="mt-4 max-w-md text-xs leading-relaxed text-muted-foreground">
                        Scan kode QR di atas menggunakan aplikasi{" "}
                        {order.paymentMethod === "gopay"
                          ? "GoPay / Gojek"
                          : "E-Wallet (GoPay, OVO, DANA, ShopeePay) atau Mobile Banking"}
                        . Pembayaran diverifikasi otomatis.
                      </p>

                      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                        {isSafeRedirectLink(order.deeplinkUrl) && (
                          <a
                            href={order.deeplinkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-5 text-xs font-semibold tracking-[0.08em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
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
                            className="inline-flex h-10 items-center gap-2 rounded-[4px] border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary"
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
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Total Tagihan
                      </p>
                      <p className="mt-1 font-display text-2xl font-bold text-foreground tabular-nums">
                        {formatIDR(order.totalAmount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy("amount", String(order.totalAmount))
                      }
                      className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-border bg-background-alt px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary"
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
                      className="flex items-start gap-2.5 rounded-[4px] border border-border bg-surface px-4 py-3 text-xs text-foreground"
                    >
                      <Info
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{statusFeedback}</span>
                    </div>
                  )}

                  {/* Actions: Cek Status Pembayaran + Lihat Daftar Pesanan */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      disabled={checkingStatus}
                      onClick={() => void runStatusCheck(false)}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.08em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover disabled:opacity-60 sm:flex-initial"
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

                  <p className="text-[11px] text-muted-foreground">
                    Halaman ini mengecek status pembayaran secara otomatis
                    setiap 10 detik. Anda tidak perlu mengirim bukti transfer
                    secara manual.
                  </p>
                </div>
              </section>

              {/* Accordion Panduan Cara Bayar */}
              {paymentMeta && paymentMeta.instructions.length > 0 && (
                <section className="overflow-hidden rounded-[8px] border border-border bg-background">
                  <div className="border-b border-border bg-background-alt px-6 py-4">
                    <h2 className="font-display text-base font-semibold text-foreground">
                      Panduan Cara Pembayaran ({paymentMeta.name})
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
                            className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-foreground transition-colors hover:bg-background-alt"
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
                            <ol className="list-decimal space-y-2 border-t border-border bg-background-alt/60 px-10 py-4 text-sm leading-relaxed text-muted-foreground">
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

        {/* Right Column (5 cols): Sticky Order Summary */}
        <aside
          aria-label="Ringkasan pesanan"
          className="lg:sticky lg:top-24 lg:col-span-5"
        >
          <div className="rounded-[8px] border border-border bg-background-alt p-7">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Ringkasan Pesanan ({totalUnits} pasang)
              </h2>
              <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                {order.orderCode}
              </span>
            </div>

            <ul className="divide-y divide-border">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start gap-4 py-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[8px] border border-border bg-surface">
                    <SneakerImage
                      src={item.imageUrl}
                      alt={item.productName}
                      sku={item.sku}
                      sizes="64px"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-foreground">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      SKU: {item.sku} · EU {item.sizeEu} · Jumlah {item.quantity}
                    </p>
                    <span
                      className={cn(
                        "mt-1 inline-flex items-center gap-1 text-[11px] font-medium",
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
                  <p className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                    {formatIDR(item.unitPrice * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-2 border-t border-border py-4 text-sm">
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
                <span
                  className={cn(
                    "font-medium tabular-nums",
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
            </div>

            <div className="flex items-baseline justify-between border-t border-border pt-4">
              <span className="text-base font-semibold text-foreground">
                Total Pembayaran
              </span>
              <span className="font-display text-xl font-bold text-foreground tabular-nums">
                {formatIDR(order.totalAmount)}
              </span>
            </div>

            <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-border pt-4 text-xs text-muted-foreground">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 stroke-[1.5] text-badge-ready-fg"
                aria-hidden="true"
              />
              <span>Jaminan 100% Authentic · Pembayaran Terenkripsi Midtrans</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
