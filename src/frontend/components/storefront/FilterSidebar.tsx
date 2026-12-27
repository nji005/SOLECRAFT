"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import type {
  AvailabilityStatus,
  CatalogFacets,
  CatalogQueryParams,
  GenderType,
} from "@/shared/types/product";
import { formatIDR } from "@/shared/utils/format-currency";
import { Sheet } from "@/frontend/components/ui/sheet";
import { cn } from "@/frontend/lib/utils";

interface FilterSidebarProps {
  facets: CatalogFacets;
  activeParams: CatalogQueryParams;
}

const GENDER_OPTIONS: Array<{ value: GenderType; label: string }> = [
  { value: "MEN", label: "Men" },
  { value: "WOMEN", label: "Women" },
  { value: "UNISEX", label: "Unisex" },
  { value: "KIDS", label: "GS/Kids" },
];

export function FilterSidebar({ facets, activeParams }: FilterSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [mobileOpen, setMobileOpen] = React.useState(false);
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

  function toggleSection(key: keyof typeof openSections) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const sliderMaxValue =
    Number.parseInt(maxPriceDraft.replace(/[^0-9]/g, ""), 10) ||
    facets.maxAvailablePrice;

  const filterContent = (
    <div className="flex flex-col">
      {/* 1. Availability */}
      <div className="border-b border-border pb-6">
        <button
          type="button"
          onClick={() => toggleSection("availability")}
          aria-expanded={openSections.availability}
          className="flex w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Availability
          </span>
          {openSections.availability ? (
            <ChevronUp className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          )}
        </button>

        {openSections.availability && (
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
                  className="group flex cursor-pointer items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        toggleSingleParam("availability", opt.value)
                      }
                      className="h-4 w-4 rounded-[3px] border-border accent-primary focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    />
                    <span className="text-[15px] text-foreground transition-colors group-hover:text-primary">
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
          onClick={() => toggleSection("brand")}
          aria-expanded={openSections.brand}
          className="flex w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Brand
          </span>
          {openSections.brand ? (
            <ChevronUp className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          )}
        </button>

        {openSections.brand && (
          <div className="flex flex-col gap-2 pt-2">
            {facets.brands.map((brand) => {
              const checked = activeParams.brands?.includes(brand.slug) ?? false;
              return (
                <label
                  key={brand.id}
                  className="group flex cursor-pointer items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMultiParam("brand", brand.slug)}
                      className="h-4 w-4 rounded-[3px] border-border accent-primary focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    />
                    <span className="text-[15px] text-foreground transition-colors group-hover:text-primary">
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

      {/* 3. Silhouette / Category */}
      <div className="border-b border-border py-6">
        <button
          type="button"
          onClick={() => toggleSection("silhouette")}
          aria-expanded={openSections.silhouette}
          className="flex w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Silhouette
          </span>
          {openSections.silhouette ? (
            <ChevronUp className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          )}
        </button>

        {openSections.silhouette && (
          <div className="flex flex-col gap-2 pt-2">
            {facets.categories.map((cat) => {
              const checked =
                activeParams.categories?.includes(cat.slug) ?? false;
              return (
                <label
                  key={cat.id}
                  className="group flex cursor-pointer items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMultiParam("category", cat.slug)}
                      className="h-4 w-4 rounded-[3px] border-border accent-primary focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    />
                    <span className="text-[15px] text-foreground transition-colors group-hover:text-primary">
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
          onClick={() => toggleSection("gender")}
          aria-expanded={openSections.gender}
          className="flex w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Gender
          </span>
          {openSections.gender ? (
            <ChevronUp className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          )}
        </button>

        {openSections.gender && (
          <div className="flex flex-wrap gap-2 pt-2">
            {GENDER_OPTIONS.map((opt) => {
              const active = activeParams.gender === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSingleParam("gender", opt.value)}
                  className={cn(
                    "rounded-full border px-4 py-1 text-[12px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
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

      {/* 5. Size EU (4-Column Interactive Grid) */}
      <div className="border-b border-border py-6">
        <button
          type="button"
          onClick={() => toggleSection("size")}
          aria-expanded={openSections.size}
          className="flex w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Size (EU)
          </span>
          {openSections.size ? (
            <ChevronUp className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          )}
        </button>

        {openSections.size && (
          <div className="grid grid-cols-4 gap-2 pt-2">
            {facets.sizes.map((size) => {
              const active = activeParams.size === size;
              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSingleParam("size", size)}
                  className={cn(
                    "h-10 rounded-[4px] border text-[15px] font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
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

      {/* 6. Price Range (IDR) */}
      <div className="py-6">
        <button
          type="button"
          onClick={() => toggleSection("price")}
          aria-expanded={openSections.price}
          className="flex w-full items-center justify-between rounded-[4px] py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
            Price Range (IDR)
          </span>
          {openSections.price ? (
            <ChevronUp className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
          )}
        </button>

        {openSections.price && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyPriceRange(minPriceDraft, maxPriceDraft);
            }}
            className="flex flex-col gap-4 pt-2"
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="price-min"
                  className="text-[12px] text-muted-foreground"
                >
                  Min
                </label>
                <input
                  id="price-min"
                  type="text"
                  inputMode="numeric"
                  placeholder={formatIDR(facets.minAvailablePrice)}
                  value={minPriceDraft}
                  onChange={(e) => setMinPriceDraft(e.target.value)}
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-2.5 text-[12px] text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="price-max"
                  className="text-[12px] text-muted-foreground"
                >
                  Max
                </label>
                <input
                  id="price-max"
                  type="text"
                  inputMode="numeric"
                  placeholder={formatIDR(facets.maxAvailablePrice)}
                  value={maxPriceDraft}
                  onChange={(e) => setMaxPriceDraft(e.target.value)}
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-2.5 text-[12px] text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="price-slider" className="sr-only">
                Maximum price slider
              </label>
              <input
                id="price-slider"
                type="range"
                min={facets.minAvailablePrice}
                max={facets.maxAvailablePrice}
                step={100000}
                value={Math.min(
                  facets.maxAvailablePrice,
                  Math.max(facets.minAvailablePrice, sliderMaxValue)
                )}
                onChange={(e) => setMaxPriceDraft(e.target.value)}
                onMouseUp={(e) =>
                  applyPriceRange(
                    minPriceDraft,
                    (e.target as HTMLInputElement).value
                  )
                }
                onTouchEnd={(e) =>
                  applyPriceRange(
                    minPriceDraft,
                    (e.target as HTMLInputElement).value
                  )
                }
                className="h-1 w-full cursor-pointer rounded-full bg-border accent-primary"
              />
              <div className="flex items-center justify-between text-[11px] text-text-muted tabular-nums">
                <span>{formatIDR(facets.minAvailablePrice)}</span>
                <span>{formatIDR(sliderMaxValue)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="h-9 w-full rounded-[4px] bg-secondary text-[11px] font-semibold tracking-[0.1em] text-secondary-foreground uppercase transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              Apply Price
            </button>
          </form>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Filter Trigger */}
      <div className="mb-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-[4px] border border-border bg-background px-4 text-xs font-semibold tracking-wider text-foreground uppercase transition-colors hover:border-primary"
        >
          <SlidersHorizontal className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
          <span>Filters</span>
        </button>
      </div>

      {/* Desktop 260px Sticky Sidebar */}
      <aside
        aria-label="Product Filters"
        className="sticky top-24 hidden w-[260px] shrink-0 self-start lg:flex lg:flex-col"
      >
        {filterContent}
      </aside>

      {/* Mobile Filter Drawer */}
      <Sheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        side="left"
        title="Filter Sneakers"
        description="Narrow by availability, brand, silhouette, size & price"
      >
        <div className="flex-1 overflow-y-auto px-6 py-4">{filterContent}</div>
      </Sheet>
    </>
  );
}
