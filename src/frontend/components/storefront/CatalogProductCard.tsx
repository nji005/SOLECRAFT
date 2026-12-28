"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Star } from "lucide-react";
import type { ProductCardItem } from "@/shared/types/product";
import { formatIDR } from "@/shared/utils/format-currency";
import { toggleWishlistAction } from "@/app/actions/wishlist.actions";
import { cn } from "@/frontend/lib/utils";
import { SneakerImage } from "./SneakerImage";

interface CatalogProductCardProps {
  product: ProductCardItem;
  initialWishlisted?: boolean;
  className?: string;
}

export function CatalogProductCard({
  product,
  initialWishlisted = false,
  className,
}: CatalogProductCardProps) {
  const router = useRouter();
  const [wishlisted, setWishlisted] = React.useState(initialWishlisted);
  const [isToggling, setIsToggling] = React.useState(false);

  async function handleWishlistClick() {
    if (isToggling) return;
    setIsToggling(true);
    const optimisticNext = !wishlisted;
    setWishlisted(optimisticNext);

    const result = await toggleWishlistAction(product.id);
    if (result.requiresAuth) {
      setWishlisted(!optimisticNext);
      router.push(`/login?callbackUrl=/products/${product.slug}`);
    } else if (!result.ok) {
      setWishlisted(!optimisticNext);
    } else {
      setWishlisted(result.wishlisted);
    }
    setIsToggling(false);
  }

  const isStealDeal = Boolean(
    product.compareAtPrice && product.compareAtPrice > product.minPrice
  );

  const mobileSizeSummary = product.defaultVariant
    ? product.variantCount > 1
      ? `EU ${product.defaultVariant.sizeEu} · ${product.variantCount} ukuran`
      : `EU ${product.defaultVariant.sizeEu}`
    : `${product.variantCount} ukuran`;

  return (
    <article
      className={cn(
        "group flex h-full flex-col justify-between rounded-[8px] border border-border bg-background p-2.5 lg:gap-4 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0",
        className
      )}
    >
      <div className="flex flex-col lg:gap-4">
        {/* Flat Stone Beige Product Image Frame */}
        <div className="relative mb-2 aspect-square w-full overflow-hidden rounded-[6px] bg-surface lg:mb-0 lg:rounded-[8px] lg:border lg:border-border">
          <Link
            href={`/products/${product.slug}`}
            className="block h-full w-full"
            aria-label={`Lihat ${product.name}`}
          >
            <SneakerImage
              src={product.primaryImageUrl}
              alt={product.name}
              brandName={product.brandName}
              sku={product.sku}
              colorway={product.colorway}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 30vw"
            />
          </Link>

          {/* Mobile Top-Left Tonal Status Pill (< lg: Ready Stock / Pre-Order / Steal Deal) */}
          <div className="pointer-events-none absolute top-1.5 left-1.5 z-10 flex flex-wrap gap-1 lg:hidden">
            {isStealDeal ? (
              <span className="inline-flex items-center rounded-full border border-badge-deal-border bg-badge-deal-bg px-2 py-1 text-[10px] font-semibold leading-none text-badge-deal-fg">
                Steal Deal
              </span>
            ) : product.hasReadyStock ? (
              <span className="inline-flex items-center rounded-full border border-badge-ready-border bg-badge-ready-bg px-2 py-1 text-[10px] font-semibold leading-none text-badge-ready-fg">
                Ready Stock
              </span>
            ) : product.hasPreOrder ? (
              <span className="inline-flex items-center rounded-full border border-badge-po-border bg-badge-po-bg px-2 py-1 text-[10px] font-semibold leading-none text-badge-po-fg">
                Pre-Order
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-border bg-background px-2 py-1 text-[10px] font-semibold leading-none text-muted-foreground">
                Habis
              </span>
            )}
          </div>

          {/* Desktop Top-Left Status Pill (lg:, unchanged) */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 hidden flex-wrap gap-1.5 lg:flex">
            {product.hasReadyStock ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-1 text-[11px] font-semibold leading-none text-badge-ready-fg">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-badge-ready-fg"
                  aria-hidden="true"
                />
                Ready Stock
              </span>
            ) : product.hasPreOrder ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-1 text-[11px] font-semibold leading-none text-badge-po-fg">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-badge-po-fg"
                  aria-hidden="true"
                />
                Pre-Order{" "}
                {product.minPoEtaDays
                  ? `${product.minPoEtaDays}–14 Hari`
                  : "7–14 Hari"}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-border bg-background px-2 py-1 text-[11px] font-semibold leading-none text-muted-foreground">
                Habis
              </span>
            )}
          </div>

          {/* Top-Right Wishlist Button (44x44 touch target on mobile, 40x40 on desktop) */}
          <button
            type="button"
            onClick={handleWishlistClick}
            disabled={isToggling}
            aria-pressed={wishlisted}
            aria-label={
              wishlisted
                ? `Hapus ${product.name} dari wishlist`
                : `Simpan ${product.name} ke wishlist`
            }
            className={cn(
              "absolute top-0.5 right-0.5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:top-2 lg:right-2 lg:h-10 lg:w-10 lg:border lg:border-border lg:bg-background/90 lg:transition-colors lg:duration-150 lg:hover:border-primary",
              wishlisted ? "text-primary" : "text-foreground"
            )}
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white/90 transition-colors hover:border-primary lg:h-auto lg:w-auto lg:border-0 lg:bg-transparent">
              <Heart
                className={cn(
                  "h-4 w-4 stroke-[1.5]",
                  wishlisted && "fill-primary"
                )}
                aria-hidden="true"
              />
            </span>
          </button>
        </div>

        {/* Product Info */}
        <div className="flex flex-col lg:gap-1">
          <p className="mb-1 text-[10px] font-semibold tracking-wider leading-none text-muted-foreground uppercase lg:hidden">
            {product.brandName}
          </p>

          <Link
            href={`/products/${product.slug}`}
            className="mb-1 line-clamp-2 font-display text-[13px] font-semibold leading-snug text-foreground transition-colors hover:text-primary lg:mb-0 lg:line-clamp-1 lg:text-[15px] lg:leading-[1.4]"
          >
            {product.name}
          </Link>

          <span className="font-mono text-[11px] text-muted-foreground tabular-nums lg:font-sans lg:text-[12px] lg:tracking-[0.04em] lg:text-text-muted">
            {product.sku}
          </span>

          {/* Mobile Available Size Summary */}
          <p className="mt-0.5 mb-2 text-[11px] text-muted-foreground tabular-nums lg:hidden">
            {mobileSizeSummary}
          </p>

          {/* Desktop Price Row */}
          <div className="hidden flex-wrap items-baseline gap-x-2 pt-1 lg:flex">
            <span className="text-[15px] font-semibold text-foreground tabular-nums">
              Mulai {formatIDR(product.minPrice)}
            </span>
            {isStealDeal && product.compareAtPrice && (
              <span className="text-[12px] text-text-muted line-through tabular-nums">
                {formatIDR(product.compareAtPrice)}
              </span>
            )}
          </div>

          {product.reviewCount > 0 && product.averageRating !== null && (
            <div className="hidden items-center gap-1 pt-0.5 lg:flex">
              <Star
                className="h-3.5 w-3.5 fill-rating stroke-[1.5] text-rating"
                aria-hidden="true"
              />
              <span className="text-[12px] font-semibold text-foreground tabular-nums">
                {product.averageRating.toFixed(1)}
              </span>
              <span className="text-[12px] text-muted-foreground tabular-nums">
                ({product.reviewCount} ulasan)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Price Stack */}
      <div className="flex flex-col lg:hidden">
        <p className="text-[14px] font-bold text-foreground tabular-nums">
          {formatIDR(product.minPrice)}
        </p>
        {isStealDeal && product.compareAtPrice && (
          <p className="text-[11px] text-muted-foreground line-through tabular-nums">
            {formatIDR(product.compareAtPrice)}
          </p>
        )}
      </div>

      {/* Desktop Action: LIHAT UKURAN (hidden on mobile per Stitch spec) */}
      <Link
        href={`/products/${product.slug}`}
        className="hidden w-full items-center justify-center rounded-[4px] bg-secondary px-4 py-2.5 text-[12px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase transition-colors duration-200 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:inline-flex"
      >
        LIHAT UKURAN
      </Link>
    </article>
  );
}
