"use client";

import * as React from "react";
import { Ruler } from "lucide-react";
import type { ProductVariantSummary } from "@/shared/types/product";
import { cn } from "@/frontend/lib/utils";

export type SizeUnit = "eu" | "us" | "uk" | "cm";

interface SizeSelectorProps {
  brandName?: string;
  variants: ProductVariantSummary[];
  selectedVariantId: string | null;
  onSelectVariant: (variant: ProductVariantSummary) => void;
  onOpenSizeGuide: () => void;
}

function formatCompactIDRDesktop(amount: number): string {
  if (amount >= 1000) {
    const thousands = Math.round(amount / 1000);
    const formatted = new Intl.NumberFormat("id-ID").format(thousands);
    return `Rp ${formatted}K`;
  }
  return `Rp ${amount}`;
}

function formatShortIDRMobile(amount: number): string {
  if (amount >= 1_000_000) {
    const jt = Math.floor((amount / 1_000_000) * 100) / 100;
    const formatted = jt.toFixed(2).replace(".", ",").replace(/,00$/, "");
    return `Rp ${formatted}jt`;
  }
  if (amount >= 1000) {
    return `Rp ${Math.round(amount / 1000)}rb`;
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
  brandName,
  variants,
  selectedVariantId,
  onSelectVariant,
  onOpenSizeGuide,
}: SizeSelectorProps) {
  const [unit, setUnit] = React.useState<SizeUnit>("eu");
  const hasAnyPreOrder = variants.some(
    (v) => v.stock > 0 && v.availabilityType === "PRE_ORDER"
  );

  return (
    <div className="flex flex-col gap-2.5 lg:gap-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-foreground lg:text-[15px]">
          <span className="lg:hidden">Pilih Ukuran (EU)</span>
          <span className="hidden lg:inline">Pilih Ukuran</span>
        </span>

        {/* Mobile Size Guide Trigger (>= 44px height) */}
        <button
          type="button"
          onClick={onOpenSizeGuide}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] px-1 text-xs font-semibold text-primary underline underline-offset-4 transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
        >
          <Ruler className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
          <span>
            {brandName ? `Panduan Ukuran ${brandName}` : "Panduan Ukuran"}
          </span>
        </button>

        {/* Desktop Unit Switcher + Size Guide */}
        <div className="hidden items-center gap-3 lg:flex">
          <div
            role="group"
            aria-label="Satuan ukuran"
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

      {/* Per-Size Pricing Grid (4-Column on Mobile min-h-[56px] & Desktop) */}
      <div
        role="radiogroup"
        aria-label="Pilihan ukuran"
        className="grid grid-cols-4 gap-2"
      >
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
                className="flex min-h-[56px] cursor-not-allowed flex-col items-center justify-center rounded-[4px] border border-border bg-surface px-1 py-2 text-center text-text-muted opacity-70 lg:min-h-0 lg:items-start lg:gap-1 lg:p-2 lg:text-left lg:opacity-60"
              >
                <span className="text-[13px] font-semibold leading-tight text-muted-foreground line-through tabular-nums lg:text-[12px]">
                  <span className="lg:hidden">EU {variant.sizeEu}</span>
                  <span className="hidden lg:inline">
                    {getSizeLabel(variant, unit)}
                  </span>
                </span>
                <span className="mt-0.5 text-[10px] leading-tight text-muted-foreground lg:mt-0 lg:text-[11px]">
                  Habis
                </span>
              </button>
            );
          }

          return (
            <button
              key={variant.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectVariant(variant)}
              className={cn(
                "relative flex min-h-[56px] flex-col items-center justify-center rounded-[4px] px-1 py-2 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0 lg:items-start lg:gap-0.5 lg:p-2 lg:text-left",
                isSelected
                  ? "border border-primary bg-primary text-primary-foreground lg:border-2 lg:border-primary lg:bg-background-alt lg:text-foreground"
                  : "border border-border bg-background text-foreground hover:border-primary"
              )}
            >
              {/* Mobile Pre-Order Amber Dot Indicator */}
              {!isReady && (
                <span
                  title="Pre-Order 7–14 hari kerja"
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full lg:hidden",
                    isSelected ? "bg-badge-po-bg" : "bg-badge-po-fg"
                  )}
                />
              )}

              <span className="text-[13px] font-semibold leading-tight tabular-nums lg:text-[12px]">
                <span className="lg:hidden">EU {variant.sizeEu}</span>
                <span className="hidden lg:inline">
                  {getSizeLabel(variant, unit)}
                </span>
              </span>

              {/* Mobile Short Price */}
              <span
                className={cn(
                  "mt-0.5 text-[10px] leading-tight tabular-nums lg:hidden",
                  isSelected
                    ? "text-primary-foreground/90"
                    : "text-muted-foreground"
                )}
              >
                {formatShortIDRMobile(variant.price)}
              </span>

              {/* Desktop Compact Price + Status */}
              <span className="hidden text-[11px] text-muted-foreground tabular-nums lg:inline">
                {formatCompactIDRDesktop(variant.price)}
              </span>
              <span
                className={cn(
                  "hidden text-[11px] font-medium lg:inline",
                  isReady ? "text-badge-ready-fg" : "text-badge-po-fg"
                )}
              >
                {isReady
                  ? "Ready"
                  : `PO ${variant.poEtaDays ? `${variant.poEtaDays}h` : "7-14h"}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mobile Pre-Order Legend */}
      {hasAnyPreOrder && (
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground lg:hidden">
          <span
            className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-badge-po-fg"
            aria-hidden="true"
          />
          <span>
            Titik amber menandakan ukuran Pre-Order (PO 7–14 hari kerja).
          </span>
        </p>
      )}
    </div>
  );
}
