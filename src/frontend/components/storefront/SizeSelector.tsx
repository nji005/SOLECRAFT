"use client";

import * as React from "react";
import type { ProductVariantSummary } from "@/shared/types/product";
import { cn } from "@/frontend/lib/utils";

export type SizeUnit = "eu" | "us" | "uk" | "cm";

interface SizeSelectorProps {
  variants: ProductVariantSummary[];
  selectedVariantId: string | null;
  onSelectVariant: (variant: ProductVariantSummary) => void;
  onOpenSizeGuide: () => void;
}

function formatCompactIDR(amount: number): string {
  if (amount >= 1000) {
    const thousands = Math.round(amount / 1000);
    const formatted = new Intl.NumberFormat("id-ID").format(thousands);
    return `Rp ${formatted}K`;
  }
  return `Rp ${amount}`;
}

function getSizeLabel(variant: ProductVariantSummary, unit: SizeUnit): string {
  switch (unit) {
    case "us":
      return `US ${variant.sizeUs}`;
    case "uk":
      return `UK ${variant.sizeUk}`;
    case "cm":
      return `${variant.sizeCm} CM`;
    default:
      return `EU ${variant.sizeEu}`;
  }
}

export function SizeSelector({
  variants,
  selectedVariantId,
  onSelectVariant,
  onOpenSizeGuide,
}: SizeSelectorProps) {
  const [unit, setUnit] = React.useState<SizeUnit>("eu");

  return (
    <div className="flex flex-col gap-4">
      {/* Header Row: Select Size + Unit Switcher + Size Guide */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[15px] font-semibold text-foreground">
          Select Size
        </span>

        <div className="flex items-center gap-3">
          {/* EU / US / UK / CM Unit Switcher */}
          <div
            role="group"
            aria-label="Size unit"
            className="inline-flex items-center gap-1 rounded-[4px] border border-border bg-surface p-1"
          >
            {(["eu", "us", "uk", "cm"] as const).map((u) => {
              const active = unit === u;
              return (
                <button
                  key={u}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setUnit(u)}
                  className={cn(
                    "rounded-[4px] px-2 py-0.5 text-[11px] font-semibold tracking-wider uppercase transition-colors",
                    active
                      ? "border border-border bg-background text-foreground"
                      : "border border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  {u}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenSizeGuide}
            className="text-[12px] font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary"
          >
            Size Guide ↗
          </button>
        </div>
      </div>

      {/* Per-Size Pricing Grid (4-Column matching Stitch code.html) */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {variants.map((variant) => {
          const isOutOfStock = variant.stock <= 0;
          const isSelected = variant.id === selectedVariantId;
          const isReady = variant.availabilityType === "READY_STOCK";

          if (isOutOfStock) {
            return (
              <button
                key={variant.id}
                type="button"
                disabled
                aria-disabled="true"
                className="flex cursor-not-allowed flex-col items-start gap-1 rounded-[4px] border border-border bg-surface p-2 text-left opacity-60"
              >
                <span className="text-[12px] font-semibold text-muted-foreground line-through tabular-nums">
                  {getSizeLabel(variant, unit)}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Sold Out
                </span>
              </button>
            );
          }

          return (
            <button
              key={variant.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectVariant(variant)}
              className={cn(
                "flex flex-col items-start gap-0.5 rounded-[4px] p-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                isSelected
                  ? "border-2 border-primary bg-background-alt"
                  : "border border-border bg-background hover:border-primary"
              )}
            >
              <span className="text-[12px] font-semibold text-foreground tabular-nums">
                {getSizeLabel(variant, unit)}
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {formatCompactIDR(variant.price)}
              </span>
              <span
                className={cn(
                  "text-[11px] font-medium",
                  isReady ? "text-badge-ready-fg" : "text-badge-po-fg"
                )}
              >
                {isReady
                  ? "Ready"
                  : `PO ${variant.poEtaDays ? `${variant.poEtaDays}d` : "7-14d"}`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
