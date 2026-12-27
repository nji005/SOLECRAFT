"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Info, Ruler } from "lucide-react";
import type { BrandWithSizeGuide } from "@/shared/types/product";
import { cn } from "@/frontend/lib/utils";

interface SizeGuideTabsProps {
  brands: BrandWithSizeGuide[];
}

export function SizeGuideTabs({ brands }: SizeGuideTabsProps) {
  const [selectedSlug, setSelectedSlug] = React.useState(
    brands[0]?.slug ?? ""
  );

  const activeBrand =
    brands.find((b) => b.slug === selectedSlug) ?? brands[0] ?? null;

  if (!activeBrand) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        Data tabel ukuran belum tersedia.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Brand Selector Pills */}
      <div
        role="tablist"
        aria-label="Pilih brand sepatu"
        className="flex flex-wrap gap-2"
      >
        {brands.map((brand) => {
          const isActive = brand.slug === activeBrand.slug;
          return (
            <button
              key={brand.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedSlug(brand.slug)}
              className={cn(
                "rounded-lg border px-4 py-2.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border bg-card text-foreground hover:border-border-strong hover:bg-secondary"
              )}
            >
              {brand.name}
            </button>
          );
        })}
      </div>

      {/* Active Brand Size Table Card */}
      <div
        role="tabpanel"
        className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-border bg-surface/60 px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Ruler className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-foreground">
                {activeBrand.name} Size Chart
              </h2>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {activeBrand.sizeGuide.unitNote}
            </p>
          </div>
          <Link
            href={`/products?brand=${activeBrand.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground underline underline-offset-4 hover:text-accent"
          >
            <span>Lihat koleksi {activeBrand.name}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {activeBrand.sizeGuide.fitNotes && (
          <div className="flex items-start gap-2.5 border-b border-border bg-badge-po-bg/50 px-6 py-3.5 text-xs text-badge-po-fg">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Fit Notes:</strong> {activeBrand.sizeGuide.fitNotes}
            </span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface/40 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                <th className="px-6 py-3.5">US</th>
                <th className="px-6 py-3.5">UK</th>
                <th className="px-6 py-3.5">EU</th>
                <th className="px-6 py-3.5">Foot Length (CM)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono text-sm">
              {activeBrand.sizeGuide.rows.map((row) => (
                <tr
                  key={`${activeBrand.slug}-${row.eu}`}
                  className="transition-colors hover:bg-surface/60"
                >
                  <td className="px-6 py-3 font-medium text-foreground">
                    {row.us}
                  </td>
                  <td className="px-6 py-3 text-muted-foreground">{row.uk}</td>
                  <td className="px-6 py-3 font-bold text-foreground">
                    EU {row.eu}
                  </td>
                  <td className="px-6 py-3 text-muted-foreground">
                    {row.cm} cm
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
