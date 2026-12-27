"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import type { ProductVariantInput } from "@/shared/schemas/admin-product.schema";
import { cn } from "@/frontend/lib/utils";

interface VariantMatrixProps {
  variants: ProductVariantInput[];
  onChange: (nextVariants: ProductVariantInput[]) => void;
}

const STANDARD_EU_PRESET: Array<{
  sizeEu: string;
  sizeUs: string;
  sizeUk: string;
  sizeCm: string;
}> = [
  { sizeEu: "39", sizeUs: "6.5", sizeUk: "6", sizeCm: "24.5" },
  { sizeEu: "40", sizeUs: "7", sizeUk: "6", sizeCm: "25" },
  { sizeEu: "41", sizeUs: "8", sizeUk: "7", sizeCm: "26" },
  { sizeEu: "42", sizeUs: "8.5", sizeUk: "7.5", sizeCm: "26.5" },
  { sizeEu: "43", sizeUs: "9.5", sizeUk: "8.5", sizeCm: "27.5" },
  { sizeEu: "44", sizeUs: "10", sizeUk: "9", sizeCm: "28" },
  { sizeEu: "45", sizeUs: "11", sizeUk: "10", sizeCm: "29" },
];

export function VariantMatrix({ variants, onChange }: VariantMatrixProps) {
  function updateRow(index: number, patch: Partial<ProductVariantInput>) {
    const next = variants.map((row, idx) =>
      idx === index ? { ...row, ...patch } : row
    );
    onChange(next);
  }

  function handleAddRow() {
    const last = variants[variants.length - 1];
    const nextEuNum = last ? parseFloat(last.sizeEu) + 1 : 40;
    const sizeEu = Number.isFinite(nextEuNum) ? String(nextEuNum) : "42";

    onChange([
      ...variants,
      {
        sizeEu,
        sizeUs: last ? String(parseFloat(last.sizeUs || "7") + 0.5) : "8.5",
        sizeUk: last?.sizeUk ?? "7.5",
        sizeCm: last?.sizeCm ?? "26.5",
        price: last?.price ?? 2499000,
        compareAtPrice: last?.compareAtPrice ?? null,
        stock: 3,
        availabilityType: "READY_STOCK",
        poEtaDays: null,
      },
    ]);
  }

  function handleQuickAddPreset() {
    const existingEus = new Set(
      variants.map((v) => v.sizeEu.trim().toLowerCase())
    );
    const defaultPrice = variants[0]?.price ?? 2499000;
    const toAdd: ProductVariantInput[] = [];

    for (const preset of STANDARD_EU_PRESET) {
      if (!existingEus.has(preset.sizeEu)) {
        toAdd.push({
          ...preset,
          price: defaultPrice,
          compareAtPrice: null,
          stock: 3,
          availabilityType: "READY_STOCK",
          poEtaDays: null,
        });
      }
    }

    if (toAdd.length > 0) {
      onChange([...variants, ...toAdd]);
    }
  }

  function handleDeleteRow(index: number) {
    if (variants.length <= 1) return;
    onChange(variants.filter((_, idx) => idx !== index));
  }

  return (
    <section
      aria-labelledby="card-matrix-heading"
      className="rounded-[8px] border border-border bg-background p-6"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h2
            id="card-matrix-heading"
            className="font-display text-base font-semibold text-foreground"
          >
            Size Variants &amp; Pricing Matrix
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Configure per-size IDR pricing, stock levels, and Ready Stock vs.
            Pre-Order availability.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleQuickAddPreset}
            className="h-9 rounded-[4px] border border-border bg-background px-3.5 text-xs font-medium text-foreground transition-colors duration-150 hover:border-primary"
          >
            + Quick Add EU 39–45
          </button>
          <button
            type="button"
            onClick={handleAddRow}
            className="h-9 rounded-[4px] bg-secondary px-3.5 text-xs font-semibold text-foreground transition-colors duration-150 hover:bg-primary hover:text-primary-foreground"
          >
            + Add Row
          </button>
        </div>
      </div>

      {/* 8-Column Editable Matrix Table */}
      <div className="overflow-x-auto rounded-[4px] border border-border">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-background-alt">
              <th className="w-16 p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                EU
              </th>
              <th className="w-16 p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                US
              </th>
              <th className="min-w-[125px] p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Price (IDR)
              </th>
              <th className="min-w-[120px] p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Compare Price
              </th>
              <th className="w-16 p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Stock
              </th>
              <th className="min-w-[122px] p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Availability
              </th>
              <th className="w-20 p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                PO Days
              </th>
              <th className="w-10 p-2 text-center text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Act
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {variants.map((row, idx) => {
              const isReady = row.availabilityType === "READY_STOCK";
              return (
                <tr key={row.id ?? `new-${idx}`}>
                  <td className="p-1.5">
                    <input
                      type="text"
                      value={row.sizeEu}
                      onChange={(e) =>
                        updateRow(idx, { sizeEu: e.target.value })
                      }
                      aria-label={`EU Size row ${idx + 1}`}
                      className="h-9 w-full rounded-[4px] border border-border bg-background px-2 text-xs text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </td>

                  <td className="p-1.5">
                    <input
                      type="text"
                      value={row.sizeUs}
                      onChange={(e) =>
                        updateRow(idx, { sizeUs: e.target.value })
                      }
                      aria-label={`US Size row ${idx + 1}`}
                      className="h-9 w-full rounded-[4px] border border-border bg-background px-2 text-xs text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </td>

                  <td className="p-1.5">
                    <input
                      type="number"
                      min={10000}
                      step={1000}
                      value={row.price}
                      onChange={(e) =>
                        updateRow(idx, {
                          price: Number.parseInt(e.target.value || "0", 10),
                        })
                      }
                      aria-label={`Price IDR row ${idx + 1}`}
                      className="h-9 w-full rounded-[4px] border border-border bg-background px-2 text-xs font-medium text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </td>

                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      placeholder="—"
                      value={row.compareAtPrice ?? ""}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        updateRow(idx, {
                          compareAtPrice: raw
                            ? Number.parseInt(raw, 10)
                            : null,
                        });
                      }}
                      aria-label={`Compare price row ${idx + 1}`}
                      className="h-9 w-full rounded-[4px] border border-border bg-background px-2 text-xs text-muted-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </td>

                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      value={row.stock}
                      onChange={(e) =>
                        updateRow(idx, {
                          stock: Math.max(
                            0,
                            Number.parseInt(e.target.value || "0", 10)
                          ),
                        })
                      }
                      aria-label={`Stock row ${idx + 1}`}
                      className="h-9 w-full rounded-[4px] border border-border bg-background px-2 text-xs text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </td>

                  <td className="p-1.5">
                    <select
                      value={row.availabilityType}
                      onChange={(e) => {
                        const nextAvail = e.target.value as
                          | "READY_STOCK"
                          | "PRE_ORDER";
                        updateRow(idx, {
                          availabilityType: nextAvail,
                          poEtaDays:
                            nextAvail === "PRE_ORDER"
                              ? row.poEtaDays ?? 10
                              : null,
                        });
                      }}
                      aria-label={`Availability row ${idx + 1}`}
                      className={cn(
                        "h-9 w-full rounded-[4px] border border-border bg-background px-2 text-xs font-medium focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring",
                        isReady ? "text-badge-ready-fg" : "text-badge-po-fg"
                      )}
                    >
                      <option value="READY_STOCK">Ready Stock</option>
                      <option value="PRE_ORDER">Pre-Order</option>
                    </select>
                  </td>

                  <td className="p-1.5">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      disabled={isReady}
                      placeholder="—"
                      value={isReady ? "" : (row.poEtaDays ?? 10)}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        updateRow(idx, {
                          poEtaDays: raw ? Number.parseInt(raw, 10) : null,
                        });
                      }}
                      aria-label={`PO ETA days row ${idx + 1}`}
                      className="h-9 w-full rounded-[4px] border border-border bg-background px-1.5 text-center text-xs text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring disabled:bg-background-alt disabled:text-muted-foreground disabled:opacity-60"
                    />
                  </td>

                  <td className="p-1.5 text-center">
                    <button
                      type="button"
                      disabled={variants.length <= 1}
                      onClick={() => handleDeleteRow(idx)}
                      aria-label={`Remove size EU ${row.sizeEu}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-background-alt hover:text-destructive disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
