"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, ChevronDown, X } from "lucide-react";
import type {
  CatalogFacets,
  CatalogQueryParams,
  CatalogSortOption,
} from "@/shared/types/product";
import { formatIDR } from "@/shared/utils/format-currency";

export function countActiveFilters(activeParams: CatalogQueryParams): number {
  let count = 0;
  count += activeParams.brands?.length ?? 0;
  count += activeParams.categories?.length ?? 0;
  if (activeParams.gender) count += 1;
  if (activeParams.size) count += 1;
  if (activeParams.availability) count += 1;
  if (activeParams.minPrice !== null && activeParams.minPrice !== undefined)
    count += 1;
  if (activeParams.maxPrice !== null && activeParams.maxPrice !== undefined)
    count += 1;
  return count;
}

interface CatalogSortDropdownProps {
  currentSort: CatalogSortOption;
}

export function CatalogSortDropdown({
  currentSort,
}: CatalogSortDropdownProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleSortChange(value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value === "bestseller") next.delete("sort");
    else next.set("sort", value);
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor="sort-select"
        className="text-[12px] font-medium text-muted-foreground"
      >
        Sort by:
      </label>
      <select
        id="sort-select"
        value={currentSort}
        onChange={(e) => handleSortChange(e.target.value)}
        className="h-10 rounded-[4px] border border-border bg-background px-4 pr-8 text-[14px] text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
      >
        <option value="bestseller">Bestsellers</option>
        <option value="newest">Newest Arrivals</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
      </select>
    </div>
  );
}

export function MobileCatalogSortSelect({
  currentSort,
}: CatalogSortDropdownProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleSortChange(value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value === "bestseller") next.delete("sort");
    else next.set("sort", value);
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="relative">
      <label htmlFor="mobile-sort-select" className="sr-only">
        Urutkan produk
      </label>
      <ArrowUpDown
        className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 stroke-[1.5] text-foreground"
        aria-hidden="true"
      />
      <select
        id="mobile-sort-select"
        value={currentSort}
        onChange={(e) => handleSortChange(e.target.value)}
        className="h-11 min-h-[44px] w-full appearance-none rounded-[4px] border border-border bg-background pr-7 pl-7 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <option value="bestseller">Urutkan: Terlaris</option>
        <option value="newest">Urutkan: Terbaru</option>
        <option value="price_asc">Harga: Terendah</option>
        <option value="price_desc">Harga: Tertinggi</option>
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 stroke-[1.5] text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
}

interface ActiveFilterChipsProps {
  activeParams: CatalogQueryParams;
  facets: CatalogFacets;
  variant?: "desktop" | "mobile";
}

interface ChipItem {
  id: string;
  label: string;
  onRemove: (next: URLSearchParams) => void;
}

export function ActiveFilterChips({
  activeParams,
  facets,
  variant = "desktop",
}: ActiveFilterChipsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const brandNameMap = React.useMemo(
    () => new Map(facets.brands.map((b) => [b.slug, b.name])),
    [facets.brands]
  );
  const categoryNameMap = React.useMemo(
    () => new Map(facets.categories.map((c) => [c.slug, c.name])),
    [facets.categories]
  );

  const chips: ChipItem[] = [];

  if (activeParams.availability) {
    chips.push({
      id: "availability",
      label:
        activeParams.availability === "READY_STOCK"
          ? "Ready Stock"
          : "Pre-Order",
      onRemove: (next) => next.delete("availability"),
    });
  }

  if (activeParams.size) {
    chips.push({
      id: "size",
      label: `EU ${activeParams.size}`,
      onRemove: (next) => next.delete("size"),
    });
  }

  for (const slug of activeParams.brands ?? []) {
    chips.push({
      id: `brand-${slug}`,
      label: brandNameMap.get(slug) ?? slug,
      onRemove: (next) => {
        const remaining = (next.get("brand") ?? "")
          .split(",")
          .filter((v) => v && v !== slug);
        if (remaining.length) next.set("brand", remaining.join(","));
        else next.delete("brand");
      },
    });
  }

  for (const slug of activeParams.categories ?? []) {
    chips.push({
      id: `category-${slug}`,
      label: categoryNameMap.get(slug) ?? slug,
      onRemove: (next) => {
        const remaining = (next.get("category") ?? "")
          .split(",")
          .filter((v) => v && v !== slug);
        if (remaining.length) next.set("category", remaining.join(","));
        else next.delete("category");
      },
    });
  }

  if (activeParams.gender) {
    const labelMap: Record<string, string> = {
      MEN: "Pria",
      WOMEN: "Wanita",
      UNISEX: "Unisex",
      KIDS: "GS/Kids",
    };
    chips.push({
      id: "gender",
      label: labelMap[activeParams.gender] ?? activeParams.gender,
      onRemove: (next) => next.delete("gender"),
    });
  }

  if (activeParams.minPrice !== null && activeParams.minPrice !== undefined) {
    chips.push({
      id: "minPrice",
      label: `Min ${formatIDR(activeParams.minPrice)}`,
      onRemove: (next) => next.delete("minPrice"),
    });
  }

  if (activeParams.maxPrice !== null && activeParams.maxPrice !== undefined) {
    chips.push({
      id: "maxPrice",
      label: `Maks ${formatIDR(activeParams.maxPrice)}`,
      onRemove: (next) => next.delete("maxPrice"),
    });
  }

  if (chips.length === 0) return null;

  function applyChange(mutator: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(searchParams.toString());
    mutator(next);
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleClearAll() {
    const next = new URLSearchParams();
    const q = searchParams.get("q");
    if (q) next.set("q", q);
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  if (variant === "mobile") {
    return (
      <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto">
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => applyChange(chip.onRemove)}
            aria-label={`Hapus filter ${chip.label}`}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium text-foreground tabular-nums transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{chip.label}</span>
            <X
              className="h-3.5 w-3.5 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          </button>
        ))}
        <button
          type="button"
          onClick={handleClearAll}
          className="inline-flex h-9 shrink-0 items-center px-2 text-xs font-semibold text-primary transition-colors hover:text-primary-hover"
        >
          Reset Semua
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          onClick={() => applyChange(chip.onRemove)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-1 text-[12px] font-medium text-foreground tabular-nums transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
        >
          <span>{chip.label}</span>
          <X
            className="h-3.5 w-3.5 stroke-[1.5] text-muted-foreground"
            aria-hidden="true"
          />
        </button>
      ))}
      <button
        type="button"
        onClick={handleClearAll}
        className="px-2 py-1 text-[12px] text-muted-foreground underline underline-offset-4 transition-colors duration-150 hover:text-primary"
      >
        Reset Semua
      </button>
    </div>
  );
}
