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
      className="border-b border-border pb-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="section-shipping-heading"
          className="font-display text-lg font-semibold text-foreground"
        >
          02. Metode Pengiriman
        </h2>
        {loadingRates ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>Menghitung tarif wilayah...</span>
          </span>
        ) : (
          zoneLabel && (
            <span className="rounded-full border border-border bg-surface px-3 py-0.5 text-xs font-medium text-muted-foreground">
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
                  "flex items-center justify-between gap-4 rounded-[4px] border p-4 transition-colors duration-150",
                  disabled
                    ? "cursor-not-allowed border-border bg-surface opacity-60"
                    : isSelected
                      ? "cursor-pointer border-primary bg-background-alt"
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
                <div className="flex items-center gap-4">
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
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {method.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {description}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-sm font-semibold tabular-nums",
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
