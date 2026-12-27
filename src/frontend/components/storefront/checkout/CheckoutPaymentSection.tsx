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
    <section aria-labelledby="section-payment-heading">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="section-payment-heading"
          className="font-display text-lg font-semibold text-foreground"
        >
          03. Pilih Metode Pembayaran
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-0.5 text-xs font-medium text-muted-foreground">
          <ShieldCheck
            className="h-3.5 w-3.5 stroke-[1.5] text-primary"
            aria-hidden="true"
          />
          <span>Verifikasi Otomatis</span>
        </span>
      </div>

      <fieldset className="space-y-6">
        <legend className="sr-only">Pilih metode pembayaran</legend>

        {/* Group 1: Transfer Virtual Account */}
        <div className="rounded-[6px] border border-border bg-background p-5">
          <div className="mb-3.5 flex items-center gap-2 border-b border-border pb-3">
            <Building2
              className="h-4 w-4 stroke-[1.5] text-primary"
              aria-hidden="true"
            />
            <h3 className="text-xs font-semibold tracking-[0.12em] text-foreground uppercase">
              Transfer Virtual Account
            </h3>
          </div>

          <div className="flex flex-col gap-2.5">
            {VA_METHODS.map((method) => {
              const isSelected = paymentMethod === method.id;
              return (
                <label
                  key={method.id}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-4 rounded-[4px] border p-3.5 transition-colors duration-150",
                    isSelected
                      ? "border-primary bg-background-alt"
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
                  <div className="flex items-center gap-3.5">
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

                    <span className="flex h-9 w-16 shrink-0 items-center justify-center rounded-[4px] border border-border bg-surface text-[11px] font-bold tracking-wider text-foreground">
                      {method.badgeText}
                    </span>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">
                        {method.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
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
        <div className="rounded-[6px] border border-border bg-background p-5">
          <div className="mb-3.5 flex items-center gap-2 border-b border-border pb-3">
            <QrCode
              className="h-4 w-4 stroke-[1.5] text-primary"
              aria-hidden="true"
            />
            <h3 className="text-xs font-semibold tracking-[0.12em] text-foreground uppercase">
              QRIS &amp; E-Wallet
            </h3>
          </div>

          <div className="flex flex-col gap-2.5">
            {EWALLET_METHODS.map((method) => {
              const isSelected = paymentMethod === method.id;
              return (
                <label
                  key={method.id}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-4 rounded-[4px] border p-3.5 transition-colors duration-150",
                    isSelected
                      ? "border-primary bg-background-alt"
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
                  <div className="flex items-center gap-3.5">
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

                    <span className="flex h-9 w-16 shrink-0 items-center justify-center rounded-[4px] border border-border bg-surface text-[11px] font-bold tracking-wider text-foreground">
                      {method.badgeText}
                    </span>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">
                        {method.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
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

      <div className="mt-4 flex items-start gap-2.5 rounded-[4px] border border-border bg-background-alt p-4">
        <Clock
          className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-primary"
          aria-hidden="true"
        />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Setelah menekan <strong>Buat Pesanan &amp; Bayar</strong>, Anda akan
          langsung diarahkan ke halaman instruksi pembayaran SoleCraft (Nomor VA
          atau kode QR). Stok ukuran pilihan Anda dikunci otomatis selama{" "}
          <strong className="text-foreground">15 menit</strong>.
        </p>
      </div>
    </section>
  );
}
