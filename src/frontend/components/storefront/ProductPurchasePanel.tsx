"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Heart,
  Lock,
  Package,
  PackageCheck,
  RefreshCw,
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
    sizePreview: false,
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
    <div className="flex flex-col lg:sticky lg:top-24 lg:col-span-5 lg:gap-6 lg:self-start">
      {/* 1. Identity & Dynamic Per-Size Price Band */}
      <div className="border-b border-border bg-background px-4 py-4 lg:border-b-0 lg:p-0">
        {/* Brand & SKU Row */}
        <div className="flex items-center justify-between gap-2 lg:gap-4">
          <Link
            href={`/products?brand=${product.brand.slug}`}
            className="text-[11px] font-bold tracking-widest text-primary uppercase transition-colors hover:text-primary-hover lg:text-[12px] lg:font-semibold lg:tracking-[0.12em]"
          >
            {product.brand.name}
          </Link>
          <span className="rounded-[4px] border border-border bg-background-alt px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums lg:bg-surface lg:px-2.5 lg:py-1 lg:font-sans lg:text-[12px]">
            SKU: {product.sku}
          </span>
        </div>

        {/* Title, Colorway & Verified Reviews Summary (ONLY real reviews) */}
        <div className="mt-1.5 flex flex-col gap-1 lg:mt-6">
          <h1 className="font-display text-[22px] font-bold leading-tight tracking-tight text-foreground lg:text-[30px] lg:leading-[1.2] lg:tracking-[-0.015em]">
            {product.name}
          </h1>

          {/* Mobile Colorway + Real Reviews Row */}
          <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[13px] text-muted-foreground lg:hidden">
            <span>{product.colorway}</span>
            {product.reviewCount > 0 && product.averageRating !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-foreground tabular-nums">
                  <span>{product.averageRating.toFixed(1).replace(".", ",")}</span>
                  <Star
                    className="h-3.5 w-3.5 fill-rating stroke-[1.5] text-rating"
                    aria-hidden="true"
                  />
                </span>
                <a
                  href="#ulasan-pembeli"
                  className="underline hover:text-primary tabular-nums"
                >
                  ({product.reviewCount} Ulasan Terverifikasi)
                </a>
              </>
            )}
          </p>

          {/* Desktop Colorway + Meta Row */}
          <p className="hidden text-[15px] text-muted-foreground lg:block">
            {product.colorway}
          </p>
          <div className="hidden flex-wrap items-center gap-2 pt-1 text-[12px] text-muted-foreground lg:flex">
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

        {/* Mobile Dynamic Per-Size Price Box (< lg, #F7F5F2 bordered box) */}
        <div className="mt-3.5 rounded-[6px] border border-border bg-background-alt p-3.5 lg:hidden">
          <div className="flex flex-wrap items-baseline gap-2">
            <p className="font-display text-[24px] font-bold leading-tight text-foreground tabular-nums">
              {selectedVariant ? formatIDR(selectedVariant.price) : "Stok Habis"}
            </p>
            {selectedVariant?.compareAtPrice &&
              selectedVariant.compareAtPrice > selectedVariant.price && (
                <span className="text-xs text-muted-foreground line-through tabular-nums">
                  {formatIDR(selectedVariant.compareAtPrice)}
                </span>
              )}
            {savingsPercent && (
              <span className="rounded-full border border-badge-deal-border bg-badge-deal-bg px-2 py-0.5 text-[10px] font-semibold text-badge-deal-fg tabular-nums">
                Hemat {savingsPercent}%
              </span>
            )}
          </div>

          {selectedVariant && (
            <>
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                Harga untuk ukuran terpilih (EU {selectedVariant.sizeEu})
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none",
                    isOutOfStock
                      ? "border-border bg-surface text-muted-foreground"
                      : isReadyStock
                        ? "border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg"
                        : "border-badge-po-border bg-badge-po-bg text-badge-po-fg"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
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
                      ? "Stok Habis"
                      : isReadyStock
                        ? "Ready Stock — Siap Kirim Hari Ini"
                        : `Pre-Order — Est. ${selectedVariant.poEtaDays ? `${selectedVariant.poEtaDays}–14` : "7–14"} Hari`}
                  </span>
                </span>
                {!isOutOfStock && (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Tersisa {selectedVariant.stock} pasang
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        {/* Desktop Dynamic Price & Availability Block (lg:, unchanged) */}
        <div className="mt-6 hidden flex-col gap-2.5 border-b border-border pb-6 lg:flex">
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-display text-[30px] font-bold leading-none text-foreground tabular-nums">
              {selectedVariant ? formatIDR(selectedVariant.price) : "Stok Habis"}
            </span>
            {selectedVariant?.compareAtPrice &&
              selectedVariant.compareAtPrice > selectedVariant.price && (
                <span className="text-[15px] text-muted-foreground line-through tabular-nums">
                  {formatIDR(selectedVariant.compareAtPrice)}
                </span>
              )}
            {savingsPercent && (
              <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-primary tabular-nums">
                Hemat {savingsPercent}%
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
                    ? "Stok Sedang Habis"
                    : isReadyStock
                      ? `Ready Stock — Siap kirim hari ini dari Jakarta, tersisa ${selectedVariant.stock} pasang`
                      : `Pre-Order ${selectedVariant.poEtaDays ? `${selectedVariant.poEtaDays}–14` : "7–14"} Hari — Kurasi partner global & Legit Check`}
                </span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Interactive Per-Size Selector */}
      <div className="border-b border-border bg-background px-4 py-4 lg:border-b-0 lg:p-0">
        <SizeSelector
          brandName={product.brand.name}
          variants={product.variants}
          selectedVariantId={selectedVariant?.id ?? null}
          onSelectVariant={(variant) => setSelectedVariant(variant)}
          onOpenSizeGuide={() => setSizeGuideOpen(true)}
        />
      </div>

      {/* 3. Desktop Purchase Action Stack (hidden on < lg where Sticky Bottom Bar handles CTA) */}
      <div className="hidden flex-col gap-2 lg:flex">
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
            aria-label={
              wishlisted ? "Hapus dari wishlist" : "Simpan ke wishlist"
            }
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

      {/* 4. Trust & Authenticity Box */}
      <div className="bg-background px-4 py-4 lg:p-0">
        <div className="flex flex-col gap-2.5 rounded-[6px] border border-border bg-background-alt p-3 lg:gap-2 lg:p-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
              aria-hidden="true"
            />
            <span className="text-xs font-medium text-foreground lg:font-normal">
              100% Autentik — Lulus Multi-Point Legit Check
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Package
              className="h-4 w-4 shrink-0 stroke-[1.5] text-primary lg:hidden"
              aria-hidden="true"
            />
            <PackageCheck
              className="hidden h-4 w-4 shrink-0 stroke-[1.5] text-primary lg:block"
              aria-hidden="true"
            />
            <span className="text-xs font-medium text-foreground lg:font-normal">
              Pengiriman Double-Box Berasuransi Nasional
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <RefreshCw
              className="h-4 w-4 shrink-0 stroke-[1.5] text-primary lg:hidden"
              aria-hidden="true"
            />
            <Lock
              className="hidden h-4 w-4 shrink-0 stroke-[1.5] text-primary lg:block"
              aria-hidden="true"
            />
            <span className="text-xs font-medium text-foreground lg:font-normal">
              <span className="lg:hidden">
                Garansi Tukar Ukuran 7 Hari (Segel Utuh)
              </span>
              <span className="hidden lg:inline">
                Pembayaran Aman Midtrans &amp; Tukar Ukuran 7 Hari
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* 5. 3 Clean Collapsible Accordions */}
      <div className="flex flex-col divide-y divide-border border-t border-b border-border bg-background px-4 lg:divide-y-0 lg:border-b-0 lg:px-0">
        {/* Accordion 1: Deskripsi Produk */}
        <div className="lg:border-b lg:border-border lg:py-4">
          <button
            type="button"
            onClick={() => toggleAccordion("description")}
            aria-expanded={openAccordions.description}
            className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[4px] py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0 lg:py-0"
          >
            <span className="text-sm font-semibold text-foreground lg:text-[15px]">
              Deskripsi Produk
            </span>
            {openAccordions.description ? (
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
          {openAccordions.description && (
            <div className="pb-4 lg:pt-2.5 lg:pb-0">
              <p className="text-[13px] leading-relaxed text-muted-foreground lg:text-[15px] lg:leading-[1.6]">
                {product.description}
              </p>
            </div>
          )}
        </div>

        {/* Accordion 2: Kebijakan Pre-Order & Pengiriman */}
        <div className="lg:border-b lg:border-border lg:py-4">
          <button
            type="button"
            onClick={() => toggleAccordion("shipping")}
            aria-expanded={openAccordions.shipping}
            className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[4px] py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0 lg:py-0"
          >
            <span className="text-sm font-semibold text-foreground lg:text-[15px]">
              Kebijakan Pre-Order &amp; Pengiriman
            </span>
            {openAccordions.shipping ? (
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
          {openAccordions.shipping && (
            <div className="pb-4 lg:pt-2.5 lg:pb-0">
              <p className="text-[13px] leading-relaxed text-muted-foreground lg:text-[15px] lg:leading-[1.6]">
                Pesanan Ready Stock sebelum pukul 15.00 WIB dikirim pada hari
                yang sama dari gudang Jakarta menggunakan double-box pelindung.
                Ukuran Pre-Order memerlukan waktu kurasi dan inspeksi keaslian
                7–14 hari kerja sebelum pengiriman nasional.
              </p>
            </div>
          )}
        </div>

        {/* Accordion 3: Pratinjau Panduan Ukuran */}
        <div
          id="size-guide-section"
          className="lg:border-b lg:border-border lg:py-4"
        >
          <button
            type="button"
            onClick={() => toggleAccordion("sizePreview")}
            aria-expanded={openAccordions.sizePreview}
            className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[4px] py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0 lg:py-0"
          >
            <span className="text-sm font-semibold text-foreground lg:text-[15px]">
              Pratinjau Panduan Ukuran {product.brand.name}
            </span>
            {openAccordions.sizePreview ? (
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

          {openAccordions.sizePreview && previewRows.length > 0 && (
            <div className="pb-4 lg:pt-3.5 lg:pb-0">
              <div className="overflow-x-auto rounded-[4px] border border-border">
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
                className="mt-2.5 inline-flex min-h-[36px] items-center text-xs font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
              >
                Buka tabel lengkap {product.brand.name} ↗
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 6. Mobile Sticky Bottom Purchase Bar (< lg ONLY) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background px-4 py-3 lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <div className="min-w-[116px]">
            <p
              className={cn(
                "text-[11px] font-semibold leading-tight tabular-nums",
                isOutOfStock
                  ? "text-muted-foreground"
                  : isReadyStock
                    ? "text-badge-ready-fg"
                    : "text-badge-po-fg"
              )}
            >
              {selectedVariant
                ? `EU ${selectedVariant.sizeEu} · ${isOutOfStock ? "Habis" : isReadyStock ? "Ready Stock" : "Pre-Order"}`
                : "Pilih Ukuran"}
            </p>
            <p className="mt-0.5 font-display text-[15px] font-bold leading-tight text-foreground tabular-nums">
              {selectedVariant ? formatIDR(selectedVariant.price) : "—"}
            </p>
          </div>

          <button
            type="button"
            disabled={isTogglingWishlist}
            onClick={handleWishlistToggle}
            aria-pressed={wishlisted}
            aria-label={
              wishlisted ? "Hapus dari wishlist" : "Simpan ke wishlist"
            }
            className={cn(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-border bg-background transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              wishlisted ? "text-primary" : "text-foreground"
            )}
          >
            <Heart
              className={cn("h-4 w-4 stroke-[1.5]", wishlisted && "fill-primary")}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className="inline-flex h-11 min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[4px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>
              {isOutOfStock
                ? "Stok Habis"
                : addedFeedback
                  ? "Masuk Tas ✓"
                  : "Tambah ke Tas"}
            </span>
          </button>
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
