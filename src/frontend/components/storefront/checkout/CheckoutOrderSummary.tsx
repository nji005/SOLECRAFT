"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";
import type { CartItem } from "@/frontend/stores/cart.store";
import { formatIDR } from "@/shared/utils/format-currency";
import { cn } from "@/frontend/lib/utils";
import { SneakerImage } from "../SneakerImage";

interface CheckoutOrderSummaryProps {
  items: CartItem[];
  totalUnits: number;
  subtotal: number;
  shippingCost: number;
  shippingSummaryLabel: string;
  paymentMethodLabel: string;
  discountAmount: number;
  totalPayment: number;
  voucherInput: string;
  onVoucherInputChange: (value: string) => void;
  appliedVoucher: { code: string; discountAmount: number } | null;
  voucherError: string | null;
  applyingVoucher: boolean;
  onApplyVoucher: () => void;
  onRemoveVoucher: () => void;
  checkoutError: string | null;
  submittingOrder: boolean;
  hasSelectedAddress: boolean;
  onPayNow: () => void;
}

export function CheckoutOrderSummary({
  items,
  totalUnits,
  subtotal,
  shippingCost,
  shippingSummaryLabel,
  paymentMethodLabel,
  discountAmount,
  totalPayment,
  voucherInput,
  onVoucherInputChange,
  appliedVoucher,
  voucherError,
  applyingVoucher,
  onApplyVoucher,
  onRemoveVoucher,
  checkoutError,
  submittingOrder,
  hasSelectedAddress,
  onPayNow,
}: CheckoutOrderSummaryProps) {
  return (
    <aside
      aria-label="Order summary"
      className="lg:sticky lg:top-24 lg:col-span-5"
    >
      <div className="rounded-[8px] border border-border bg-background-alt p-7">
        <h2 className="border-b border-border pb-4 font-display text-lg font-semibold text-foreground">
          Ringkasan Pesanan ({totalUnits} pasang)
        </h2>

        {/* Itemized List */}
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.variantId} className="flex items-start gap-4 py-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[8px] border border-border bg-surface">
                <SneakerImage
                  src={item.imageUrl}
                  alt={item.productName}
                  brandName={item.brandName}
                  sku={item.sku}
                  colorway={item.colorway}
                  sizes="64px"
                />
                <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground tabular-nums">
                  {item.quantity}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug text-foreground">
                  {item.productName}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  SKU: {item.sku}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-medium text-foreground tabular-nums">
                    EU {item.sizeEu}
                  </span>
                  <span className="text-muted-foreground">·</span>
                  {item.availabilityType === "READY_STOCK" ? (
                    <span className="inline-flex items-center gap-1 font-medium text-badge-ready-fg">
                      <span className="h-1.5 w-1.5 rounded-full bg-badge-ready-fg" />
                      Ready Stock
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-badge-po-fg">
                      <span className="h-1.5 w-1.5 rounded-full bg-badge-po-fg" />
                      Pre-Order ({item.poEtaDays ?? 7}–14 Hari)
                    </span>
                  )}
                  <span className="text-muted-foreground">·</span>
                  <span className="text-muted-foreground tabular-nums">
                    Jumlah {item.quantity}
                  </span>
                </div>
              </div>

              <p className="shrink-0 text-right text-sm font-semibold text-foreground tabular-nums">
                {formatIDR(item.price * item.quantity)}
              </p>
            </li>
          ))}
        </ul>

        {/* Promo Voucher Row */}
        <div className="border-t border-border py-4">
          <label
            htmlFor="voucher-input"
            className="mb-2 block text-xs font-semibold tracking-wider text-foreground uppercase"
          >
            Kode Voucher Promo
          </label>
          <div className="flex items-center gap-2">
            <input
              id="voucher-input"
              type="text"
              value={voucherInput}
              onChange={(e) =>
                onVoucherInputChange(e.target.value.toUpperCase())
              }
              placeholder="Masukkan kode voucher (misal SOLECRAFT10)"
              className="h-10 flex-1 rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground uppercase placeholder:normal-case placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="button"
              disabled={applyingVoucher}
              onClick={onApplyVoucher}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[4px] bg-secondary px-4 text-xs font-semibold tracking-wider text-foreground uppercase transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
            >
              {applyingVoucher ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                "TERAPKAN"
              )}
            </button>
          </div>

          {voucherError && (
            <p
              role="alert"
              className="mt-1.5 text-xs font-medium text-destructive"
            >
              {voucherError}
            </p>
          )}

          {appliedVoucher && (
            <div className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-badge-ready-fg bg-background px-3.5 py-1 text-xs font-medium text-badge-ready-fg">
              <span className="tabular-nums">
                ✓ {appliedVoucher.code} digunakan — -
                {formatIDR(appliedVoucher.discountAmount)}
              </span>
              <button
                type="button"
                onClick={onRemoveVoucher}
                aria-label={`Hapus voucher ${appliedVoucher.code}`}
                className="rounded-full text-badge-ready-fg hover:text-foreground"
              >
                <X className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Cost Breakdown */}
        <div
          className="flex flex-col gap-2 border-t border-border py-4 text-sm"
          aria-live="polite"
        >
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium text-foreground tabular-nums">
              {formatIDR(subtotal)}
            </span>
          </div>

          {appliedVoucher && discountAmount > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                Diskon Voucher ({appliedVoucher.code})
              </span>
              <span className="font-medium text-badge-ready-fg tabular-nums">
                -{formatIDR(discountAmount)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              {shippingSummaryLabel}
            </span>
            <span
              className={cn(
                "font-medium tabular-nums",
                shippingCost === 0 ? "text-badge-ready-fg" : "text-foreground"
              )}
            >
              {shippingCost === 0 ? "GRATIS" : formatIDR(shippingCost)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Metode Pembayaran</span>
            <span className="font-medium text-foreground">
              {paymentMethodLabel}
            </span>
          </div>
        </div>

        {/* Total Payment */}
        <div
          className="mb-6 flex items-baseline justify-between border-t border-border pt-4"
          aria-live="polite"
        >
          <span className="text-base font-semibold text-foreground">
            Total Pembayaran
          </span>
          <span className="font-display text-xl font-bold text-foreground tabular-nums">
            {formatIDR(totalPayment)}
          </span>
        </div>

        {checkoutError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-[4px] border border-badge-deal-border bg-badge-deal-bg p-3 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{checkoutError}</span>
          </div>
        )}

        {/* Primary Core API Pay CTA */}
        <button
          type="button"
          disabled={submittingOrder || !hasSelectedAddress}
          onClick={onPayNow}
          className="group flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.08em] text-primary-foreground uppercase tabular-nums transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submittingOrder ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>MEMBUAT PESANAN &amp; KODE BAYAR...</span>
            </>
          ) : (
            <>
              <span>BUAT PESANAN &amp; BAYAR — {formatIDR(totalPayment)}</span>
              <ArrowRight
                className="h-4 w-4 stroke-[1.5] transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </>
          )}
        </button>

        {!hasSelectedAddress && (
          <p className="mt-2 text-center text-xs font-medium text-badge-po-fg">
            Silakan simpan dan pilih alamat pengiriman pada langkah 01 terlebih
            dahulu.
          </p>
        )}

        <div className="mt-4 flex items-center justify-center gap-1.5 text-muted-foreground">
          <CheckCircle2
            className="h-3.5 w-3.5 shrink-0 stroke-[1.5] text-badge-ready-fg"
            aria-hidden="true"
          />
          <p className="text-xs text-muted-foreground">
            Jaminan 100% Authentic · Stok Terverifikasi
          </p>
        </div>
      </div>
    </aside>
  );
}
