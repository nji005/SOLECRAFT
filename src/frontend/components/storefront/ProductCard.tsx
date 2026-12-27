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
        "group flex h-full flex-col justify-between gap-4",
        className
      )}
    >
      <div className="flex flex-col gap-4">
        {/* Flat Stone Beige Product Image Frame (8px radius, 1px hairline border) */}
        <div className="relative aspect-square w-full overflow-hidden rounded-[8px] border border-border bg-surface">
          <Link
            href={`/products/${product.slug}`}
            className="block h-full w-full"
            aria-label={`View ${product.name}`}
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

          {/* Top-Left Compact Status Pill */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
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
                Pre-Order {product.minPoEtaDays ? `${product.minPoEtaDays}–14 Days` : "7–14 Days"}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-border bg-background px-2 py-1 text-[11px] font-semibold leading-none text-muted-foreground">
                Sold Out
              </span>
            )}
          </div>

          {/* Top-Right Circular Wishlist Button (40x40 matching Stitch) */}
          <button
            type="button"
            disabled={isTogglingWishlist}
            onClick={handleWishlistClick}
            aria-pressed={wishlisted}
            aria-label={
              wishlisted
                ? `Remove ${product.name} from wishlist`
                : `Add ${product.name} to wishlist`
            }
            className={cn(
              "absolute top-2 right-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/90 transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              wishlisted ? "text-primary" : "text-foreground"
            )}
          >
            <Heart
              className={cn("h-4 w-4 stroke-[1.5]", wishlisted && "fill-primary")}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Product Details (Stitch 15px title, 12px SKU, 15px bold IDR, stars) */}
        <div className="flex flex-col gap-1">
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-1 font-display text-[15px] font-semibold leading-[1.4] text-foreground transition-colors hover:text-primary"
          >
            {product.name}
          </Link>

          <span className="text-[12px] tracking-[0.04em] text-text-muted tabular-nums">
            {product.sku}
          </span>

          <div className="flex flex-wrap items-baseline gap-x-2 pt-1">
            <span className="text-[15px] font-bold text-foreground tabular-nums">
              {formatIDR(product.minPrice)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.minPrice && (
              <span className="text-[12px] text-text-muted line-through tabular-nums">
                {formatIDR(product.compareAtPrice)}
              </span>
            )}
          </div>

          {product.reviewCount > 0 && product.averageRating !== null && (
            <div className="flex items-center gap-1 pt-0.5">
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

      {/* Full-Width Oat Sand Secondary Button (#DDD6CC -> #6E543E on hover) */}
      <button
        type="button"
        disabled={isOutOfStock}
        onClick={handleAddToCart}
        className="w-full rounded-[4px] bg-secondary px-4 py-2.5 text-[12px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase transition-colors duration-200 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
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
