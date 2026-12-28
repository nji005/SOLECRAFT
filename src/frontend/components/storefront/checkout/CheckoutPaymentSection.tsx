"use client";

import * as React from "react";
import { Building2, Clock, QrCode, ShieldCheck } from "lucide-react";
import {
  PAYMENT_METHODS,
  type PaymentMethodId,
} from "@/shared/types/payment";
import { cn } from "@/frontend/lib/utils";

interface CheckoutPaymentSectionProps {
  paymentMethod: PaymentMethodId;
  onSelectPaymentMethod: (id: PaymentMethodId) => void;
}

const VA_METHODS = PAYMENT_METHODS.filter(
  (m) => m.group === "Virtual Account"
);
const EWALLET_METHODS = PAYMENT_METHODS.filter(
  (m) => m.group === "QRIS & E-Wallet"
);

export function CheckoutPaymentSection({
  paymentMethod,
  onSelectPaymentMethod,
}: CheckoutPaymentSectionProps) {
  return (
    <section
      aria-labelledby="section-payment-heading"
      className="rounded-[8px] border border-border bg-background p-4 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 lg:mb-6">
        <div>
          <h2
            id="section-payment-heading"
            className="font-display text-[15px] font-semibold text-foreground lg:text-lg"
          >
            03. Pilih Metode Pembayaran
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground lg:hidden">
            Instruksi bayar langsung tampil di halaman berikutnya tanpa popup.
          </p>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-0.5 text-xs font-medium text-muted-foreground lg:inline-flex">
          <ShieldCheck
            className="h-3.5 w-3.5 stroke-[1.5] text-primary"
            aria-hidden="true"
          />
          <span>Verifikasi Otomatis</span>
        </span>
      </div>

      <fieldset className="space-y-4 lg:space-y-6">
        <legend className="sr-only">Pilih metode pembayaran</legend>

        {/* Group 1: Transfer Virtual Account */}
        <div className="lg:rounded-[6px] lg:border lg:border-border lg:bg-background lg:p-5">
          <div className="mb-2 flex items-center gap-2 lg:mb-3.5 lg:border-b lg:border-border lg:pb-3">
            <Building2
              className="hidden h-4 w-4 stroke-[1.5] text-primary lg:block"
              aria-hidden="true"
            />
            <h3 className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase lg:text-xs lg:text-foreground">
              Transfer Virtual Account
            </h3>
          </div>

          <div className="flex flex-col gap-2 lg:gap-2.5">
            {VA_METHODS.map((method) => {
              const isSelected = paymentMethod === method.id;
              return (
                <label
                  key={method.id}
                  className={cn(
                    "flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-[6px] border px-3 py-2.5 transition-colors duration-150 lg:gap-4 lg:rounded-[4px] lg:p-3.5",
                    isSelected
                      ? "border-primary bg-background-alt/60 ring-1 ring-primary lg:bg-background-alt lg:ring-0"
                      : "border-border bg-background hover:border-primary"
                  )}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={method.id}
                    checked={isSelected}
                    onChange={() => onSelectPaymentMethod(method.id)}
                    className="sr-only"
                  />
                  <div className="flex min-w-0 items-center gap-2.5 lg:gap-3.5">
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border bg-background",
                        isSelected ? "border-primary" : "border-border"
                      )}
                    >
                      {isSelected && (
                        <span className="h-2 w-2 rounded-full bg-primary" />
                      )}
                    </span>

                    <span
                      className={cn(
                        "flex h-7 w-12 shrink-0 items-center justify-center rounded-[4px] border border-border text-[10px] font-bold tracking-wider text-foreground lg:h-9 lg:w-16 lg:bg-surface lg:text-[11px]",
                        isSelected ? "bg-background" : "bg-surface"
                      )}
                    >
                      {method.badgeText}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground lg:text-sm">
                        {method.name}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground lg:text-xs">
                        {method.subtitle}
                      </p>
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Group 2: QRIS & E-Wallet */}
        <div className="pt-1 lg:rounded-[6px] lg:border lg:border-border lg:bg-background lg:p-5 lg:pt-5">
          <div className="mb-2 flex items-center gap-2 lg:mb-3.5 lg:border-b lg:border-border lg:pb-3">
            <QrCode
              className="hidden h-4 w-4 stroke-[1.5] text-primary lg:block"
              aria-hidden="true"
            />
            <h3 className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase lg:text-xs lg:text-foreground">
              QRIS &amp; E-Wallet
            </h3>
          </div>

          <div className="flex flex-col gap-2 lg:gap-2.5">
            {EWALLET_METHODS.map((method) => {
              const isSelected = paymentMethod === method.id;
              return (
                <label
                  key={method.id}
                  className={cn(
                    "flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-[6px] border px-3 py-2.5 transition-colors duration-150 lg:gap-4 lg:rounded-[4px] lg:p-3.5",
                    isSelected
                      ? "border-primary bg-background-alt/60 ring-1 ring-primary lg:bg-background-alt lg:ring-0"
                      : "border-border bg-background hover:border-primary"
                  )}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={method.id}
                    checked={isSelected}
                    onChange={() => onSelectPaymentMethod(method.id)}
                    className="sr-only"
                  />
                  <div className="flex min-w-0 items-center gap-2.5 lg:gap-3.5">
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border bg-background",
                        isSelected ? "border-primary" : "border-border"
                      )}
                    >
                      {isSelected && (
                        <span className="h-2 w-2 rounded-full bg-primary" />
                      )}
                    </span>

                    <span
                      className={cn(
                        "flex h-7 w-12 shrink-0 items-center justify-center rounded-[4px] border border-border text-[10px] font-bold tracking-wider text-foreground lg:h-9 lg:w-16 lg:bg-surface lg:text-[11px]",
                        isSelected ? "bg-background" : "bg-surface"
                      )}
                    >
                      {method.badgeText}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground lg:text-sm">
                        {method.name}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground lg:text-xs">
                        {method.subtitle}
                      </p>
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </fieldset>

      <div className="mt-3 flex items-start gap-2.5 rounded-[4px] border border-border bg-background-alt p-3 lg:mt-4 lg:p-4">
        <Clock
          className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-primary"
          aria-hidden="true"
        />
        <p className="text-[11px] leading-relaxed text-muted-foreground lg:text-xs">
          Setelah menekan <strong>Bayar Sekarang</strong>, Anda akan langsung
          diarahkan ke halaman instruksi pembayaran SoleCraft (Nomor VA atau
          kode QR). Stok ukuran pilihan Anda dikunci otomatis selama{" "}
          <strong className="text-foreground">15 menit</strong>.
        </p>
      </div>
    </section>
  );
}
