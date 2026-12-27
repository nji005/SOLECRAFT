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

  return (
    <section id="bestsellers" className="w-full bg-background pb-[72px]">
      <div className="mx-auto w-full max-w-[1520px] px-6 lg:px-10 xl:px-12">
        <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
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
              {[
                { id: "bestsellers" as const, label: "Terlaris" },
                { id: "newest" as const, label: "Terbaru" },
                { id: "deals" as const, label: "Steal Deal" },
              ].map((tab) => {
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

        <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
