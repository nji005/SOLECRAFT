"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Heart,
  Lock,
  PackageCheck,
  ShieldCheck,
  Star,
} from "lucide-react";
import type {
  ProductDetailItem,
  ProductVariantSummary,
} from "@/shared/types/product";
import { formatIDR } from "@/shared/utils/format-currency";
import { useCartStore } from "@/frontend/stores/cart.store";
import { toggleWishlistAction } from "@/app/actions/wishlist.actions";
import { cn } from "@/frontend/lib/utils";
import { SizeSelector } from "./SizeSelector";
import { SizeGuideModal } from "./SizeGuideModal";

interface ProductPurchasePanelProps {
  product: ProductDetailItem;
  initialWishlisted: boolean;
}

export function ProductPurchasePanel({
  product,
  initialWishlisted,
}: ProductPurchasePanelProps) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);

  const defaultVariant = React.useMemo(() => {
    const inStock = product.variants.filter((v) => v.stock > 0);
    const readyFirst = inStock.find((v) => v.availabilityType === "READY_STOCK");
    return readyFirst ?? inStock[0] ?? product.variants[0] ?? null;
  }, [product.variants]);

  const [selectedVariant, setSelectedVariant] =
    React.useState<ProductVariantSummary | null>(defaultVariant);
  const [sizeGuideOpen, setSizeGuideOpen] = React.useState(false);
  const [wishlisted, setWishlisted] = React.useState(initialWishlisted);
  const [isTogglingWishlist, setIsTogglingWishlist] = React.useState(false);
  const [addedFeedback, setAddedFeedback] = React.useState(false);

  const [openAccordions, setOpenAccordions] = React.useState({
    description: true,
    shipping: false,
    sizePreview: true,
  });

  const primaryImage =
    product.images.find((i) => i.isPrimary)?.url ??
    product.images[0]?.url ??
    null;

  const isOutOfStock = !selectedVariant || selectedVariant.stock <= 0;
  const isReadyStock = selectedVariant?.availabilityType === "READY_STOCK";

  const savingsPercent =
    selectedVariant?.compareAtPrice &&
    selectedVariant.compareAtPrice > selectedVariant.price
      ? Math.round(
          ((selectedVariant.compareAtPrice - selectedVariant.price) /
            selectedVariant.compareAtPrice) *
            100
        )
      : null;

  function buildCartPayload() {
    if (!selectedVariant) return null;
    return {
      variantId: selectedVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      brandName: product.brand.name,
      sku: product.sku,
      colorway: product.colorway,
      sizeEu: selectedVariant.sizeEu,
      sizeUs: selectedVariant.sizeUs,
      price: selectedVariant.price,
      compareAtPrice: selectedVariant.compareAtPrice,
      availabilityType: selectedVariant.availabilityType,
      poEtaDays: selectedVariant.poEtaDays,
      stock: selectedVariant.stock,
      imageUrl: primaryImage,
    };
  }

  function handleAddToCart() {
    const payload = buildCartPayload();
    if (!payload) return;
    addItem(payload, 1);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1200);
  }

  function handleBuyNow() {
    const payload = buildCartPayload();
    if (!payload) return;
    addItem(payload, 1, false);
    router.push("/checkout");
  }

  async function handleWishlistToggle() {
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

  function toggleAccordion(key: keyof typeof openAccordions) {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  // Preview 5 rows centered around selected size (or mid-range EU 40-44)
  const previewRows = React.useMemo(() => {
    const rows = product.brand.sizeGuide.rows;
    if (rows.length <= 5) return rows;
    const matchIdx = selectedVariant
      ? rows.findIndex(
          (r) =>
            r.eu.trim().toLowerCase() ===
            selectedVariant.sizeEu.trim().toLowerCase()
        )
      : -1;
    const center = matchIdx !== -1 ? matchIdx : Math.floor(rows.length / 2);
    const start = Math.max(0, Math.min(rows.length - 5, center - 2));
    return rows.slice(start, start + 5);
  }, [product.brand.sizeGuide.rows, selectedVariant]);

  return (
    <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
      {/* Brand & SKU Row */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href={`/products?brand=${product.brand.slug}`}
          className="text-[12px] font-semibold tracking-[0.12em] text-primary uppercase transition-colors hover:text-primary-hover"
        >
          {product.brand.name}
        </Link>
        <span className="rounded-[4px] border border-border bg-surface px-2.5 py-1 text-[12px] text-muted-foreground tabular-nums">
          SKU: {product.sku}
        </span>
      </div>

      {/* Title, Colorway & Verified Reviews Summary */}
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[28px] font-bold leading-[1.2] tracking-[-0.015em] text-foreground sm:text-[30px]">
          {product.name}
        </h1>
        <p className="text-[15px] text-muted-foreground">{product.colorway}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[12px] text-muted-foreground">
          <span>
            {product.category.name} · {product.gender}
          </span>
          <span aria-hidden="true">·</span>
          {product.reviewCount > 0 && product.averageRating !== null ? (
            <a
              href="#ulasan-pembeli"
              className="inline-flex items-center gap-1 font-medium text-foreground hover:text-primary"
            >
              <Star
                className="h-3.5 w-3.5 fill-rating stroke-[1.5] text-rating"
                aria-hidden="true"
              />
              <span className="font-semibold tabular-nums">
                {product.averageRating.toFixed(1)}
              </span>
              <span className="text-muted-foreground tabular-nums">
                ({product.reviewCount} ulasan terverifikasi)
              </span>
            </a>
          ) : (
            <span>Belum ada ulasan</span>
          )}
        </div>
      </div>

      {/* Dynamic Per-Size Price & Availability Block */}
      <div className="flex flex-col gap-2.5 border-b border-border pb-6">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-display text-[30px] font-bold leading-none text-foreground tabular-nums">
            {selectedVariant ? formatIDR(selectedVariant.price) : "Sold Out"}
          </span>
          {selectedVariant?.compareAtPrice &&
            selectedVariant.compareAtPrice > selectedVariant.price && (
              <span className="text-[15px] text-muted-foreground line-through tabular-nums">
                {formatIDR(selectedVariant.compareAtPrice)}
              </span>
            )}
          {savingsPercent && (
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-primary tabular-nums">
              Save {savingsPercent}%
            </span>
          )}
        </div>

        {selectedVariant && (
          <div>
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full border border-border bg-background-alt px-3.5 py-1 text-[12px] font-semibold",
                isOutOfStock
                  ? "text-muted-foreground"
                  : isReadyStock
                    ? "text-badge-ready-fg"
                    : "text-badge-po-fg"
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  isOutOfStock
                    ? "bg-muted-foreground"
                    : isReadyStock
                      ? "bg-badge-ready-fg"
                      : "bg-badge-po-fg"
                )}
                aria-hidden="true"
              />
              <span>
                {isOutOfStock
                  ? "Currently Sold Out"
                  : isReadyStock
                    ? `Ready Stock — Ships today from Jakarta, ${selectedVariant.stock} pair${selectedVariant.stock > 1 ? "s" : ""} left`
                    : `Pre-Order ${selectedVariant.poEtaDays ? `${selectedVariant.poEtaDays}–14` : "7–14"} Days — Authenticated from global partner`}
              </span>
            </span>
          </div>
        )}
      </div>

      {/* Interactive Size Selector */}
      <SizeSelector
        variants={product.variants}
        selectedVariantId={selectedVariant?.id ?? null}
        onSelectVariant={(variant) => setSelectedVariant(variant)}
        onOpenSizeGuide={() => setSizeGuideOpen(true)}
      />

      {/* Purchase Action Stack */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
          className="h-12 w-full rounded-[4px] bg-primary text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase tabular-nums transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isOutOfStock
            ? "STOK HABIS"
            : addedFeedback
              ? "MASUK KERANJANG"
              : `TAMBAH KE KERANJANG — ${formatIDR(selectedVariant.price)}`}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleBuyNow}
            className="h-12 flex-1 rounded-[4px] border border-primary bg-background text-[12px] font-semibold tracking-[0.12em] text-primary uppercase transition-colors duration-150 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            BELI SEKARANG
          </button>

          <button
            type="button"
            disabled={isTogglingWishlist}
            onClick={handleWishlistToggle}
            aria-pressed={wishlisted}
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            className={cn(
              "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[4px] border border-border bg-background transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              wishlisted ? "text-primary" : "text-foreground"
            )}
          >
            <Heart
              className={cn("h-5 w-5 stroke-[1.5]", wishlisted && "fill-primary")}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Trust & Authenticity Box */}
      <div className="flex flex-col gap-2 rounded-[6px] border border-border bg-background-alt p-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck
            className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
            aria-hidden="true"
          />
          <span className="text-[12px] text-foreground">
            100% Authentic — Multi-Point Legit Checked
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <PackageCheck
            className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
            aria-hidden="true"
          />
          <span className="text-[12px] text-foreground">
            Original Box &amp; Extra Laces Included
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <Lock
            className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
            aria-hidden="true"
          />
          <span className="text-[12px] text-foreground">
            Secure Payment via Midtrans (QRIS, VA, Cards)
          </span>
        </div>
      </div>

      {/* Clean Accordion Details */}
      <div className="flex flex-col border-t border-border">
        {/* 1. Product Description */}
        <div className="border-b border-border py-4">
          <button
            type="button"
            onClick={() => toggleAccordion("description")}
            aria-expanded={openAccordions.description}
            className="flex w-full items-center justify-between rounded-[4px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span className="text-[15px] font-semibold text-foreground">
              Product Description
            </span>
            {openAccordions.description ? (
              <ChevronUp className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
            )}
          </button>
          {openAccordions.description && (
            <div className="pt-2.5">
              <p className="text-[15px] leading-[1.6] text-muted-foreground">
                {product.description}
              </p>
            </div>
          )}
        </div>

        {/* 2. Pre-Order & Shipping Policy */}
        <div className="border-b border-border py-4">
          <button
            type="button"
            onClick={() => toggleAccordion("shipping")}
            aria-expanded={openAccordions.shipping}
            className="flex w-full items-center justify-between rounded-[4px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span className="text-[15px] font-semibold text-foreground">
              Pre-Order &amp; Shipping Policy
            </span>
            {openAccordions.shipping ? (
              <ChevronUp className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
            )}
          </button>
          {openAccordions.shipping && (
            <div className="pt-2.5">
              <p className="text-[15px] leading-[1.6] text-muted-foreground">
                Ready Stock pairs ship same-day from our Jakarta vault for
                orders placed before 15:00 WIB with double-box protection.
                Pre-Order sizes arrive in 7–14 business days from verified
                global boutiques, followed by our full multi-point legit check
                before local dispatch.
              </p>
            </div>
          )}
        </div>

        {/* 3. Brand Size Guide Preview */}
        <div id="size-guide-section" className="border-b border-border py-4">
          <button
            type="button"
            onClick={() => toggleAccordion("sizePreview")}
            aria-expanded={openAccordions.sizePreview}
            className="flex w-full items-center justify-between rounded-[4px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span className="text-[15px] font-semibold text-foreground">
              {product.brand.name} Size Guide Preview
            </span>
            {openAccordions.sizePreview ? (
              <ChevronUp className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
            )}
          </button>

          {openAccordions.sizePreview && previewRows.length > 0 && (
            <div className="pt-3.5">
              <div className="overflow-hidden rounded-[4px] border border-border">
                <table className="w-full border-collapse text-left">
                  <thead className="border-b border-border bg-background-alt">
                    <tr>
                      <th className="px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        US
                      </th>
                      <th className="px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        UK
                      </th>
                      <th className="px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        EU
                      </th>
                      <th className="px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        CM
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-[12px] text-foreground tabular-nums">
                    {previewRows.map((row) => {
                      const isMatch =
                        selectedVariant &&
                        row.eu.trim().toLowerCase() ===
                          selectedVariant.sizeEu.trim().toLowerCase();
                      return (
                        <tr
                          key={`${row.us}-${row.eu}`}
                          className={cn(
                            isMatch && "bg-background-alt font-semibold"
                          )}
                        >
                          <td className="px-3 py-1.5">{row.us}</td>
                          <td className="px-3 py-1.5">{row.uk}</td>
                          <td className="px-3 py-1.5">{row.eu}</td>
                          <td className="px-3 py-1.5">{row.cm}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="mt-2.5 text-xs font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
              >
                Open full {product.brand.name} size chart ↗
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Full Per-Brand Size Guide Modal */}
      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        brandName={product.brand.name}
        sizeGuide={product.brand.sizeGuide}
        selectedEu={selectedVariant?.sizeEu ?? null}
      />
    </div>
  );
}
