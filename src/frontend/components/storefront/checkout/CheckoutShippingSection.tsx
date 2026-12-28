"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import {
  calculateShippingCost,
  SHIPPING_METHODS,
  type ShippingMethodId,
} from "@/shared/schemas/checkout.schema";
import type { QuotedShippingMethod } from "@/shared/types/shipping";
import { formatIDR } from "@/shared/utils/format-currency";
import { cn } from "@/frontend/lib/utils";

interface CheckoutShippingSectionProps {
  shippingMethodId: ShippingMethodId;
  onSelectShippingMethod: (id: ShippingMethodId) => void;
  subtotal: number;
  hasPreOrderItems: boolean;
  instantAddressEligible: boolean;
  quotedMethods?: QuotedShippingMethod[] | null;
  zoneLabel?: string | null;
  loadingRates?: boolean;
}

export function CheckoutShippingSection({
  shippingMethodId,
  onSelectShippingMethod,
  subtotal,
  hasPreOrderItems,
  instantAddressEligible,
  quotedMethods,
  zoneLabel,
  loadingRates = false,
}: CheckoutShippingSectionProps) {
  return (
    <section
      aria-labelledby="section-shipping-heading"
      className="rounded-[8px] border border-border bg-background p-4 lg:rounded-none lg:border-0 lg:border-b lg:bg-transparent lg:p-0 lg:pb-8"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 lg:mb-6">
        <h2
          id="section-shipping-heading"
          className="font-display text-[15px] font-semibold text-foreground lg:text-lg"
        >
          02. Metode Pengiriman
        </h2>
        {loadingRates ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground lg:text-xs">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>Menghitung tarif wilayah...</span>
          </span>
        ) : (
          zoneLabel && (
            <span className="rounded-full bg-surface px-2.5 py-1 text-[11px] font-medium leading-none text-muted-foreground lg:border lg:border-border lg:px-3 lg:py-0.5 lg:text-xs">
              Zona: {zoneLabel}
            </span>
          )
        )}
      </div>

      <fieldset>
        <legend className="sr-only">Pilih kurir pengiriman</legend>
        <div className="flex flex-col gap-2.5">
          {SHIPPING_METHODS.map((method) => {
            const quoted = quotedMethods?.find((q) => q.id === method.id);
            const isSelected = shippingMethodId === method.id;
            const blockedByPreOrder = Boolean(
              method.readyStockOnly && hasPreOrderItems
            );
            const blockedByArea =
              method.id === "instant" && !instantAddressEligible;
            const disabled = quoted
              ? !quoted.available
              : blockedByPreOrder || blockedByArea;
            const cost =
              quoted?.cost ?? calculateShippingCost(method.id, subtotal);
            const description = disabled
              ? quoted?.unavailableReason ??
                (blockedByPreOrder
                  ? "Tidak tersedia karena keranjang berisi item Pre-Order"
                  : "Hanya tersedia untuk alamat wilayah Jakarta & Jabodetabek")
              : quoted?.description ?? method.description;

            return (
              <label
                key={method.id}
                className={cn(
                  "flex min-h-[56px] items-center justify-between gap-3 rounded-[6px] border p-3 transition-colors duration-150 lg:gap-4 lg:rounded-[4px] lg:p-4",
                  disabled
                    ? "cursor-not-allowed border-border bg-surface opacity-60"
                    : isSelected
                      ? "cursor-pointer border-primary bg-background-alt/50 ring-1 ring-primary lg:bg-background-alt lg:ring-0"
                      : "cursor-pointer border-border bg-background hover:border-primary"
                )}
              >
                <input
                  type="radio"
                  name="shipping_method"
                  value={method.id}
                  disabled={disabled}
                  checked={isSelected}
                  onChange={() => onSelectShippingMethod(method.id)}
                  className="sr-only"
                />
                <div className="flex min-w-0 items-start gap-2.5 lg:items-center lg:gap-4">
                  <span
                    className={cn(
                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border bg-background lg:mt-0",
                      isSelected ? "border-primary" : "border-border"
                    )}
                  >
                    {isSelected && (
                      <span className="h-2 w-2 rounded-full bg-primary" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground lg:text-sm">
                      {method.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground lg:text-xs">
                      {description}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-xs font-bold tabular-nums lg:text-sm lg:font-semibold",
                    cost === 0 ? "text-badge-ready-fg" : "text-foreground"
                  )}
                >
                  {cost === 0 ? "GRATIS" : formatIDR(cost)}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}
