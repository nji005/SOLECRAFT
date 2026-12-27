"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Star } from "lucide-react";
import type { ProductCardItem } from "@/shared/types/product";
import { formatIDR } from "@/shared/utils/format-currency";
import { useCartStore } from "@/frontend/stores/cart.store";
import { toggleWishlistAction } from "@/app/actions/wishlist.actions";
import { cn } from "@/frontend/lib/utils";
import { SneakerImage } from "./SneakerImage";

interface ProductCardProps {
  product: ProductCardItem;
  initialWishlisted?: boolean;
  className?: string;
}

export function ProductCard({
  product,
  initialWishlisted = false,
  className,
}: ProductCardProps) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const [wishlisted, setWishlisted] = React.useState(initialWishlisted);
  const [isTogglingWishlist, setIsTogglingWishlist] = React.useState(false);
  const [addedFeedback, setAddedFeedback] = React.useState(false);

  async function handleWishlistClick() {
    if (isTogglingWishlist) return;
    setIsTogglingWishlist(true);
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
    setIsTogglingWishlist(false);
  }

  const isOutOfStock = product.totalStock <= 0 || !product.defaultVariant;

  function handleAddToCart() {
    if (!product.defaultVariant) return;

    addItem({
      variantId: product.defaultVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      brandName: product.brandName,
      sku: product.sku,
      colorway: product.colorway,
      sizeEu: product.defaultVariant.sizeEu,
      sizeUs: product.defaultVariant.sizeUs,
      price: product.defaultVariant.price,
      compareAtPrice: product.defaultVariant.compareAtPrice,
      availabilityType: product.defaultVariant.availabilityType,
      poEtaDays: product.defaultVariant.poEtaDays,
      stock: product.defaultVariant.stock,
      imageUrl: product.primaryImageUrl,
    });

    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1200);
  }

  return (
    <article
      className={cn(
        "group flex h-full flex-col justify-between rounded-[8px] border border-border bg-background p-2.5 lg:gap-4 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0",
        className
      )}
    >
      <div className="flex flex-col lg:gap-4">
        {/* Product Image Frame */}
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
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          </Link>

          {/* Top-Left Tonal Status Pill */}
          <div className="pointer-events-none absolute top-1.5 left-1.5 z-10 flex flex-wrap gap-1.5 lg:top-3 lg:left-3">
            {product.hasReadyStock ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-badge-ready-border bg-badge-ready-bg px-2 py-1 text-[10px] font-semibold leading-none text-badge-ready-fg lg:border-border lg:bg-background lg:text-[11px]">
                <span
                  className="hidden h-1.5 w-1.5 rounded-full bg-badge-ready-fg lg:inline-block"
                  aria-hidden="true"
                />
                Ready Stock
              </span>
            ) : product.hasPreOrder ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-badge-po-border bg-badge-po-bg px-2 py-1 text-[10px] font-semibold leading-none text-badge-po-fg lg:border-border lg:bg-background lg:text-[11px]">
                <span
                  className="hidden h-1.5 w-1.5 rounded-full bg-badge-po-fg lg:inline-block"
                  aria-hidden="true"
                />
                <span className="lg:hidden">Pre-Order</span>
                <span className="hidden lg:inline">
                  Pre-Order{" "}
                  {product.minPoEtaDays
                    ? `${product.minPoEtaDays}–14 Hari`
                    : "7–14 Hari"}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-border bg-background px-2 py-1 text-[10px] font-semibold leading-none text-muted-foreground lg:text-[11px]">
                Habis
              </span>
            )}
          </div>

          {/* Top-Right Wishlist Button (44x44 touch target on mobile, 40x40 on desktop) */}
          <button
            type="button"
            disabled={isTogglingWishlist}
            onClick={handleWishlistClick}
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

        {/* Product Details */}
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

          <span className="mb-2 font-mono text-[11px] text-muted-foreground tabular-nums lg:mb-0 lg:font-sans lg:text-[12px] lg:tracking-[0.04em] lg:text-text-muted">
            {product.sku}
          </span>

          {/* Desktop Price Row */}
          <div className="hidden flex-wrap items-baseline gap-x-2 pt-1 lg:flex">
            <span className="text-[15px] font-bold text-foreground tabular-nums">
              {formatIDR(product.minPrice)}
            </span>
            {product.compareAtPrice &&
              product.compareAtPrice > product.minPrice && (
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

      {/* Mobile Bottom Price Row (pinned cleanly to bottom of 2-col card) */}
      <div className="flex flex-wrap items-baseline gap-x-1.5 lg:hidden">
        <span className="text-[14px] font-bold text-foreground tabular-nums">
          {formatIDR(product.minPrice)}
        </span>
        {product.compareAtPrice && product.compareAtPrice > product.minPrice && (
          <span className="text-[11px] text-text-muted line-through tabular-nums">
            {formatIDR(product.compareAtPrice)}
          </span>
        )}
      </div>

      {/* Desktop Full-Width Oat Sand Secondary Button (hidden on mobile per Stitch spec) */}
      <button
        type="button"
        disabled={isOutOfStock}
        onClick={handleAddToCart}
        className="hidden w-full rounded-[4px] bg-secondary px-4 py-2.5 text-[12px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase transition-colors duration-200 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 lg:block"
      >
        {isOutOfStock
          ? "STOK HABIS"
          : addedFeedback
            ? "MASUK KERANJANG"
            : "TAMBAH KE KERANJANG"}
      </button>
    </article>
  );
}
