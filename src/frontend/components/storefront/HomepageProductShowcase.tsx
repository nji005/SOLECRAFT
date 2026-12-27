"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ProductCardItem } from "@/shared/types/product";
import { cn } from "@/frontend/lib/utils";
import { ProductCard } from "./ProductCard";

interface HomepageProductShowcaseProps {
  bestSellers: ProductCardItem[];
  newArrivals: ProductCardItem[];
  stealDeals: ProductCardItem[];
  wishlistedIds?: string[];
}

type ShowcaseTab = "bestsellers" | "newest" | "deals";

export function HomepageProductShowcase({
  bestSellers,
  newArrivals,
  stealDeals,
  wishlistedIds = [],
}: HomepageProductShowcaseProps) {
  const [activeTab, setActiveTab] = React.useState<ShowcaseTab>("bestsellers");
  const wishlistSet = React.useMemo(
    () => new Set(wishlistedIds),
    [wishlistedIds]
  );

  const products =
    activeTab === "bestsellers"
      ? bestSellers.slice(0, 4)
      : activeTab === "newest"
        ? newArrivals.slice(0, 4)
        : stealDeals.slice(0, 4);

  const viewAllHref =
    activeTab === "bestsellers"
      ? "/products?sort=bestseller"
      : activeTab === "newest"
        ? "/products?sort=newest"
        : "/collections/steal-deal";

  const tabs: Array<{ id: ShowcaseTab; label: string }> = [
    { id: "bestsellers", label: "Terlaris" },
    { id: "newest", label: "Terbaru" },
    { id: "deals", label: "Steal Deal" },
  ];

  return (
    <section
      id="bestsellers"
      aria-labelledby="bestseller-heading"
      className="w-full border-b border-border bg-background-alt px-4 py-8 lg:border-b-0 lg:bg-background lg:px-0 lg:py-0 lg:pb-[72px]"
    >
      <div className="mx-auto w-full max-w-[1520px] lg:px-10 xl:px-12">
        {/* Mobile Header + 44px Underline Tabs (< lg) */}
        <div className="mb-4 lg:hidden">
          <p className="mb-1 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
            PILIHAN UTAMA
          </p>
          <h2
            id="bestseller-heading"
            className="mb-3 font-display text-[19px] font-semibold text-foreground"
          >
            {activeTab === "bestsellers"
              ? "Produk Terlaris"
              : activeTab === "newest"
                ? "Produk Terbaru"
                : "Pilihan Steal Deal"}
          </h2>

          <div
            role="tablist"
            aria-label="Filter produk"
            className="flex items-center gap-4 border-b border-border"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "-mb-px min-h-[44px] border-b-2 pb-2 text-xs transition-colors",
                    isActive
                      ? "border-primary font-semibold text-foreground"
                      : "border-transparent font-medium text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Header + Tabs (lg:, unchanged) */}
        <div className="mb-12 hidden flex-row items-end justify-between gap-4 lg:flex">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold tracking-[0.12em] text-text-muted uppercase">
              {activeTab === "bestsellers"
                ? "TERLARIS"
                : activeTab === "newest"
                  ? "TERBARU"
                  : "STEAL DEAL"}
            </span>
            <h2 className="font-display text-[30px] font-semibold leading-[1.2] tracking-[-0.015em] text-foreground">
              {activeTab === "bestsellers"
                ? "Pasangan Paling Dicari"
                : activeTab === "newest"
                  ? "Rilisan Terbaru di Katalog"
                  : "Pilihan Steal Deal Terkurasi"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div
              role="tablist"
              aria-label="Filter koleksi unggulan"
              className="flex items-center gap-4 border-b border-border"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "-mb-px border-b-2 pb-1.5 text-[13px] font-medium transition-colors",
                      isActive
                        ? "border-primary font-semibold text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <Link
              href={viewAllHref}
              className="group inline-flex items-center gap-1 text-[15px] font-medium text-foreground transition-colors duration-150 hover:text-primary"
            >
              <span>Lihat semua</span>
              <ArrowRight
                className="h-4 w-4 stroke-[1.5] transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {/* Product Grid: 2 cols (gap-3) on mobile, 4 cols (gap-6) on desktop */}
        <div className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-4 lg:gap-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              initialWishlisted={wishlistSet.has(product.id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
