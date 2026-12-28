"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import type {
  AvailabilityStatus,
  CatalogFacets,
  CatalogQueryParams,
  CatalogSortOption,
  GenderType,
} from "@/shared/types/product";
import { formatIDR } from "@/shared/utils/format-currency";
import { Sheet } from "@/frontend/components/ui/sheet";
import { cn } from "@/frontend/lib/utils";
import {
  ActiveFilterChips,
  countActiveFilters,
  MobileCatalogSortSelect,
} from "./CatalogControls";

interface FilterSidebarProps {
  facets: CatalogFacets;
  activeParams: CatalogQueryParams;
}

interface MobileCatalogStickyBarProps {
  facets: CatalogFacets;
  activeParams: CatalogQueryParams;
  currentSort: CatalogSortOption;
}

const GENDER_OPTIONS: Array<{ value: GenderType; label: string }> = [
  { value: "MEN", label: "Pria" },
  { value: "WOMEN", label: "Wanita" },
  { value: "UNISEX", label: "Unisex" },
  { value: "KIDS", label: "GS/Kids" },
];

function useCatalogFilterForm(
  facets: CatalogFacets,
  activeParams: CatalogQueryParams
) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [openSections, setOpenSections] = React.useState({
    availability: true,
    brand: true,
    silhouette: true,
    gender: true,
    size: true,
    price: true,
  });

  const [minPriceDraft, setMinPriceDraft] = React.useState<string>(
    activeParams.minPrice ? String(activeParams.minPrice) : ""
  );
  const [maxPriceDraft, setMaxPriceDraft] = React.useState<string>(
    activeParams.maxPrice ? String(activeParams.maxPrice) : ""
  );

  React.useEffect(() => {
    setMinPriceDraft(
      activeParams.minPrice ? String(activeParams.minPrice) : ""
    );
    setMaxPriceDraft(
      activeParams.maxPrice ? String(activeParams.maxPrice) : ""
    );
  }, [activeParams.minPrice, activeParams.maxPrice]);

  function pushParams(mutate: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(searchParams.toString());
    mutate(next);
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function toggleMultiParam(key: "brand" | "category", value: string) {
    pushParams((next) => {
      const current = (next.get(key) ?? "")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      const exists = current.includes(value);
      const updated = exists
        ? current.filter((v) => v !== value)
        : [...current, value];

      if (updated.length > 0) {
        next.set(key, updated.join(","));
      } else {
        next.delete(key);
      }
    });
  }

  function toggleSingleParam(
    key: "availability" | "gender" | "size",
    value: string
  ) {
    pushParams((next) => {
      if (next.get(key)?.toUpperCase() === value.toUpperCase()) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });
  }

  function applyPriceRange(minVal: string, maxVal: string) {
    pushParams((next) => {
      const cleanMin = minVal.replace(/[^0-9]/g, "");
      const cleanMax = maxVal.replace(/[^0-9]/g, "");
      if (cleanMin) next.set("minPrice", cleanMin);
      else next.delete("minPrice");
      if (cleanMax) next.set("maxPrice", cleanMax);
      else next.delete("maxPrice");
    });
  }

  function resetAllFilters() {
    const next = new URLSearchParams();
    const q = searchParams.get("q");
    if (q) next.set("q", q);
    const sort = searchParams.get("sort");
    if (sort) next.set("sort", sort);
    setMinPriceDraft("");
    setMaxPriceDraft("");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function toggleSection(key: keyof typeof openSections) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const sliderMaxValue =
    Number.parseInt(maxPriceDraft.replace(/[^0-9]/g, ""), 10) ||
    facets.maxAvailablePrice;

  return {
    openSections,
    minPriceDraft,
    maxPriceDraft,
    sliderMaxValue,
    setMinPriceDraft,
    setMaxPriceDraft,
    toggleMultiParam,
    toggleSingleParam,
    applyPriceRange,
    resetAllFilters,
    toggleSection,
  };
}

function FilterSectionsBody({
  facets,
  activeParams,
  form,
  idPrefix,
  hideInlinePriceSubmit = false,
}: {
  facets: CatalogFacets;
  activeParams: CatalogQueryParams;
  form: ReturnType<typeof useCatalogFilterForm>;
  idPrefix: string;
  hideInlinePriceSubmit?: boolean;
}) {
  return (
    <div className="flex flex-col">
      {/* 1. Ketersediaan */}
      <div className="border-b border-border pb-6">
        <button
          type="button"
          onClick={() => form.toggleSection("availability")}
          aria-expanded={form.openSections.availability}
          className="flex min-h-[44px] w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Ketersediaan
          </span>
          {form.openSections.availability ? (
            <ChevronUp
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </button>

        {form.openSections.availability && (
          <div className="flex flex-col gap-2 pt-2">
            {(
              [
                {
                  value: "READY_STOCK" as AvailabilityStatus,
                  label: "Ready Stock",
                  count: facets.readyStockCount,
                },
                {
                  value: "PRE_ORDER" as AvailabilityStatus,
                  label: "Pre-Order",
                  count: facets.preOrderCount,
                },
              ] as const
            ).map((opt) => {
              const checked = activeParams.availability === opt.value;
              return (
                <label
                  key={opt.value}
                  className="group flex min-h-[36px] cursor-pointer items-center justify-between lg:min-h-0"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        form.toggleSingleParam("availability", opt.value)
                      }
                      className="h-4 w-4 rounded-[3px] border-border accent-primary focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    />
                    <span className="text-[14px] text-foreground transition-colors group-hover:text-primary lg:text-[15px]">
                      {opt.label}
                    </span>
                  </span>
                  <span className="text-[12px] text-muted-foreground tabular-nums">
                    ({opt.count})
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Brand */}
      <div className="border-b border-border py-6">
        <button
          type="button"
          onClick={() => form.toggleSection("brand")}
          aria-expanded={form.openSections.brand}
          className="flex min-h-[44px] w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Brand
          </span>
          {form.openSections.brand ? (
            <ChevronUp
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </button>

        {form.openSections.brand && (
          <div className="flex flex-col gap-2 pt-2">
            {facets.brands.map((brand) => {
              const checked = activeParams.brands?.includes(brand.slug) ?? false;
              return (
                <label
                  key={brand.id}
                  className="group flex min-h-[36px] cursor-pointer items-center justify-between lg:min-h-0"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => form.toggleMultiParam("brand", brand.slug)}
                      className="h-4 w-4 rounded-[3px] border-border accent-primary focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    />
                    <span className="text-[14px] text-foreground transition-colors group-hover:text-primary lg:text-[15px]">
                      {brand.name}
                    </span>
                  </span>
                  <span className="text-[12px] text-muted-foreground tabular-nums">
                    ({brand.productCount})
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Siluet / Kategori */}
      <div className="border-b border-border py-6">
        <button
          type="button"
          onClick={() => form.toggleSection("silhouette")}
          aria-expanded={form.openSections.silhouette}
          className="flex min-h-[44px] w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Siluet / Kategori
          </span>
          {form.openSections.silhouette ? (
            <ChevronUp
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </button>

        {form.openSections.silhouette && (
          <div className="flex flex-col gap-2 pt-2">
            {facets.categories.map((cat) => {
              const checked =
                activeParams.categories?.includes(cat.slug) ?? false;
              return (
                <label
                  key={cat.id}
                  className="group flex min-h-[36px] cursor-pointer items-center justify-between lg:min-h-0"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        form.toggleMultiParam("category", cat.slug)
                      }
                      className="h-4 w-4 rounded-[3px] border-border accent-primary focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    />
                    <span className="text-[14px] text-foreground transition-colors group-hover:text-primary lg:text-[15px]">
                      {cat.name}
                    </span>
                  </span>
                  <span className="text-[12px] text-muted-foreground tabular-nums">
                    ({cat.productCount})
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Gender */}
      <div className="border-b border-border py-6">
        <button
          type="button"
          onClick={() => form.toggleSection("gender")}
          aria-expanded={form.openSections.gender}
          className="flex min-h-[44px] w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Gender
          </span>
          {form.openSections.gender ? (
            <ChevronUp
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </button>

        {form.openSections.gender && (
          <div className="flex flex-wrap gap-2 pt-2">
            {GENDER_OPTIONS.map((opt) => {
              const active = activeParams.gender === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => form.toggleSingleParam("gender", opt.value)}
                  className={cn(
                    "min-h-[40px] rounded-full border px-4 py-1 text-[12px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:border-primary"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Ukuran EU (4-Column Interactive Grid) */}
      <div className="border-b border-border py-6">
        <button
          type="button"
          onClick={() => form.toggleSection("size")}
          aria-expanded={form.openSections.size}
          className="flex min-h-[44px] w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Ukuran (EU)
          </span>
          {form.openSections.size ? (
            <ChevronUp
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </button>

        {form.openSections.size && (
          <div className="grid grid-cols-4 gap-2 pt-2">
            {facets.sizes.map((size) => {
              const active = activeParams.size === size;
              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={active}
                  onClick={() => form.toggleSingleParam("size", size)}
                  className={cn(
                    "min-h-[44px] rounded-[4px] border text-[14px] font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:h-10 lg:min-h-0 lg:text-[15px]",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:border-primary"
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. Rentang Harga (IDR) */}
      <div className="py-6">
        <button
          type="button"
          onClick={() => form.toggleSection("price")}
          aria-expanded={form.openSections.price}
          className="flex min-h-[44px] w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Rentang Harga (IDR)
          </span>
          {form.openSections.price ? (
            <ChevronUp
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </button>

        {form.openSections.price && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              form.applyPriceRange(form.minPriceDraft, form.maxPriceDraft);
            }}
            className="flex flex-col gap-4 pt-2"
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor={`${idPrefix}-price-min`}
                  className="text-[12px] text-muted-foreground"
                >
                  Min
                </label>
                <input
                  id={`${idPrefix}-price-min`}
                  type="text"
                  inputMode="numeric"
                  placeholder={formatIDR(facets.minAvailablePrice)}
                  value={form.minPriceDraft}
                  onChange={(e) => form.setMinPriceDraft(e.target.value)}
                  className="h-11 w-full rounded-[4px] border border-border bg-background px-2.5 text-[12px] text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 lg:h-10"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor={`${idPrefix}-price-max`}
                  className="text-[12px] text-muted-foreground"
                >
                  Maks
                </label>
                <input
                  id={`${idPrefix}-price-max`}
                  type="text"
                  inputMode="numeric"
                  placeholder={formatIDR(facets.maxAvailablePrice)}
                  value={form.maxPriceDraft}
                  onChange={(e) => form.setMaxPriceDraft(e.target.value)}
                  className="h-11 w-full rounded-[4px] border border-border bg-background px-2.5 text-[12px] text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 lg:h-10"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${idPrefix}-price-slider`} className="sr-only">
                Slider harga maksimum
              </label>
              <input
                id={`${idPrefix}-price-slider`}
                type="range"
                min={facets.minAvailablePrice}
                max={facets.maxAvailablePrice}
                step={100000}
                value={Math.min(
                  facets.maxAvailablePrice,
                  Math.max(facets.minAvailablePrice, form.sliderMaxValue)
                )}
                onChange={(e) => form.setMaxPriceDraft(e.target.value)}
                onMouseUp={(e) =>
                  form.applyPriceRange(
                    form.minPriceDraft,
                    (e.target as HTMLInputElement).value
                  )
                }
                onTouchEnd={(e) =>
                  form.applyPriceRange(
                    form.minPriceDraft,
                    (e.target as HTMLInputElement).value
                  )
                }
                className="h-1.5 w-full cursor-pointer rounded-full bg-border accent-primary lg:h-1"
              />
              <div className="flex items-center justify-between text-[11px] text-text-muted tabular-nums">
                <span>{formatIDR(facets.minAvailablePrice)}</span>
                <span>{formatIDR(form.sliderMaxValue)}</span>
              </div>
            </div>

            {!hideInlinePriceSubmit && (
              <button
                type="submit"
                className="h-9 w-full rounded-[4px] bg-secondary text-[11px] font-semibold tracking-[0.1em] text-secondary-foreground uppercase transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                Terapkan Harga
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

/**
 * Sticky Filter & Sort Utility Bar + 6-Section Filter Drawer strictly for `< lg` mobile/tablet.
 */
export function MobileCatalogStickyBar({
  facets,
  activeParams,
  currentSort,
}: MobileCatalogStickyBarProps) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const form = useCatalogFilterForm(facets, activeParams);
  const activeCount = countActiveFilters(activeParams);

  function handleApplyAndClose() {
    const cleanMin = form.minPriceDraft.replace(/[^0-9]/g, "");
    const cleanMax = form.maxPriceDraft.replace(/[^0-9]/g, "");
    const currentMin = activeParams.minPrice ? String(activeParams.minPrice) : "";
    const currentMax = activeParams.maxPrice ? String(activeParams.maxPrice) : "";
    if (cleanMin !== currentMin || cleanMax !== currentMax) {
      form.applyPriceRange(form.minPriceDraft, form.maxPriceDraft);
    }
    setDrawerOpen(false);
  }

  function handleResetAndClose() {
    form.resetAllFilters();
    setDrawerOpen(false);
  }

  return (
    <>
      <section
        aria-label="Filter dan Urutkan"
        className="sticky top-[56px] z-30 border-b border-border bg-background px-4 py-3 lg:hidden"
      >
        <div className="grid grid-cols-2 gap-2">
          {/* Left: Filter Drawer Trigger */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-11 min-h-[44px] items-center justify-center gap-2 rounded-[4px] border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <SlidersHorizontal
              className="h-4 w-4 stroke-[1.5]"
              aria-hidden="true"
            />
            <span>Filter</span>
            {activeCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold leading-none text-white tabular-nums">
                {activeCount}
              </span>
            )}
          </button>

          {/* Right: Sort Dropdown */}
          <MobileCatalogSortSelect currentSort={currentSort} />
        </div>

        {/* Active Filter Pills Scroll Row */}
        <ActiveFilterChips
          activeParams={activeParams}
          facets={facets}
          variant="mobile"
        />
      </section>

      {/* Mobile 6-Section Filter Drawer */}
      <Sheet
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        side="left"
        title="Filter Sneaker"
        description="Ketersediaan · Brand · Siluet · Gender · Ukuran EU · Harga"
      >
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <FilterSectionsBody
            facets={facets}
            activeParams={activeParams}
            form={form}
            idPrefix="mobile"
            hideInlinePriceSubmit
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t border-border bg-background px-5 py-3.5">
          <button
            type="button"
            onClick={handleResetAndClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleApplyAndClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            Terapkan Filter
          </button>
        </div>
      </Sheet>
    </>
  );
}

/**
 * Desktop 260px Sticky Filter Sidebar (`lg:` only).
 */
export function FilterSidebar({ facets, activeParams }: FilterSidebarProps) {
  const form = useCatalogFilterForm(facets, activeParams);

  return (
    <aside
      aria-label="Filter Produk"
      className="sticky top-24 hidden w-[260px] shrink-0 self-start lg:flex lg:flex-col"
    >
      <FilterSectionsBody
        facets={facets}
        activeParams={activeParams}
        form={form}
        idPrefix="desktop"
      />
    </aside>
  );
}
