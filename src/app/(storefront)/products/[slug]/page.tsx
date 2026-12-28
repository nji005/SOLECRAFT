import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Star } from "lucide-react";
import { getProductDetailBySlug } from "@/server/services/product.service";
import { getUserWishlistIdsAction } from "@/app/actions/wishlist.actions";
import { formatIDR } from "@/shared/utils/format-currency";
import { ProductGallery } from "@/frontend/components/storefront/ProductGallery";
import { ProductPurchasePanel } from "@/frontend/components/storefront/ProductPurchasePanel";
import { SneakerImage } from "@/frontend/components/storefront/SneakerImage";

export const dynamic = "force-dynamic";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);

  if (!product) {
    return { title: "Sneaker Tidak Ditemukan" };
  }

  const prices = product.variants.map((v) => v.price);
  const startingPrice = prices.length > 0 ? Math.min(...prices) : null;
  const priceText = startingPrice
    ? ` Mulai dari ${formatIDR(startingPrice)}.`
    : "";
  const description = `${product.name} (${product.sku}) — ${product.colorway}.${priceText} 100% Authentic Legit Checked di SoleCraft Indonesia.`;
  const primaryImg = product.images[0]?.url;
  const ogImage =
    primaryImg && !primaryImg.includes("res.cloudinary.com/demo/")
      ? primaryImg
      : "/images/stitch/hero-1.webp";

  return {
    title: `${product.name} (${product.sku})`,
    description,
    keywords: [
      product.name,
      product.sku,
      product.brand.name,
      product.category.name,
      product.colorway,
      "authentic sneakers indonesia",
    ],
    alternates: {
      canonical: `/products/${product.slug}`,
    },
    openGraph: {
      title: `${product.name} (${product.sku}) | SoleCraft Footwear`,
      description,
      url: `/products/${product.slug}`,
      images: [{ url: ogImage, alt: product.name }],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const [product, wishlistIds] = await Promise.all([
    getProductDetailBySlug(slug),
    getUserWishlistIdsAction(),
  ]);

  if (!product) {
    notFound();
  }

  const initialWishlisted = wishlistIds.includes(product.id);

  return (
    <div className="bg-background pb-24 text-foreground lg:pb-0">
      {/* Breadcrumb Strip */}
      <div className="w-full border-b border-border bg-background">
        <div className="mx-auto w-full max-w-[1520px] px-4 py-2.5 lg:px-10 lg:py-4 xl:px-12">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 truncate text-[11px] text-muted-foreground lg:text-[12px]"
          >
            <Link
              href="/"
              className="shrink-0 transition-colors hover:text-primary"
            >
              Beranda
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/products?brand=${product.brand.slug}`}
              className="shrink-0 transition-colors hover:text-primary"
            >
              {product.brand.name}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate font-semibold text-foreground">
              {product.name}
            </span>
          </nav>
        </div>
      </div>

      {/* Main 2-Column Product Hero (Mobile Stacked Edge-to-Edge / Desktop 58% Gallery + 42% Sticky Panel) */}
      <section className="w-full border-b border-border bg-background py-0 lg:py-12">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 items-start gap-0 px-0 lg:grid-cols-12 lg:gap-12 lg:px-10 xl:px-12">
          <ProductGallery
            productName={product.name}
            brandName={product.brand.name}
            sku={product.sku}
            images={product.images}
          />

          <ProductPurchasePanel
            product={product}
            initialWishlisted={initialWishlisted}
          />
        </div>
      </section>

      {/* Verified Buyer Reviews Section (Real DB Reviews Only) */}
      <section
        id="ulasan-pembeli"
        className="w-full border-b border-border bg-background-alt py-6 lg:py-14"
      >
        <div className="mx-auto w-full max-w-[1520px] px-4 lg:px-10 xl:px-12">
          {/* Mobile Header (< lg) */}
          <div className="mb-3 flex items-center justify-between gap-2 lg:hidden">
            <h2 className="font-display text-[17px] font-bold tracking-tight text-foreground">
              Ulasan Pembeli Terverifikasi
              {product.reviewCount > 0 ? ` (${product.reviewCount})` : ""}
            </h2>
            {product.reviewCount > 0 && product.averageRating !== null && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground tabular-nums">
                <span>{product.averageRating.toFixed(1).replace(".", ",")}</span>
                <Star
                  className="h-3.5 w-3.5 fill-rating stroke-[1.5] text-rating"
                  aria-hidden="true"
                />
              </span>
            )}
          </div>

          {/* Desktop Header (lg:, unchanged) */}
          <div className="mb-8 hidden flex-wrap items-end justify-between gap-4 lg:flex">
            <div>
              <span className="text-[12px] font-semibold tracking-[0.12em] text-text-muted uppercase">
                ULASAN TERVERIFIKASI
              </span>
              <h2 className="mt-1 font-display text-[26px] font-semibold leading-[1.2] tracking-[-0.015em] text-foreground">
                Ulasan Pembeli
              </h2>
            </div>
            {product.reviewCount > 0 && product.averageRating !== null && (
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-1.5 text-sm">
                <Star
                  className="h-4 w-4 fill-rating stroke-[1.5] text-rating"
                  aria-hidden="true"
                />
                <span className="font-bold text-foreground tabular-nums">
                  {product.averageRating.toFixed(1)} / 5.0
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  dari {product.reviewCount} pembeli terverifikasi
                </span>
              </div>
            )}
          </div>

          {product.reviews.length === 0 ? (
            <div className="rounded-[8px] border border-border bg-background p-5 text-center lg:p-8">
              <p className="text-sm font-medium text-foreground">
                Belum ada ulasan untuk sepatu ini.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Ulasan hanya dapat ditulis oleh pembeli yang pesanannya telah
                berstatus selesai diterima.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {product.reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="flex flex-col justify-between gap-3 rounded-[8px] border border-border bg-background p-3.5 lg:gap-4 lg:p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-foreground lg:hidden">
                          {rev.reviewerName}
                        </span>
                        <span className="rounded-full border border-badge-ready-border bg-badge-ready-bg px-2 py-0.5 text-[10px] font-semibold text-badge-ready-fg">
                          Pembeli Terverifikasi
                        </span>
                      </div>

                      <div
                        className="flex items-center gap-0.5 text-rating"
                        aria-label={`${rev.rating} dari 5 bintang`}
                      >
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 stroke-[1.5] ${
                              i < rev.rating ? "fill-rating" : "text-border"
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-start gap-3 lg:mt-3 lg:flex-col">
                      <p className="flex-1 text-[13px] leading-relaxed text-muted-foreground lg:text-sm lg:text-foreground">
                        {rev.comment}
                      </p>
                      {rev.photoUrl && /^https?:\/\//i.test(rev.photoUrl) && (
                        <a
                          href={rev.photoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block h-14 w-14 shrink-0 overflow-hidden rounded-[6px] border border-border bg-surface transition-opacity hover:opacity-90 lg:h-24 lg:w-24"
                        >
                          <div className="relative h-full w-full">
                            <SneakerImage
                              src={rev.photoUrl}
                              alt={`Foto ulasan oleh ${rev.reviewerName}`}
                              sizes="96px"
                            />
                          </div>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="hidden items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground lg:flex">
                    <span className="font-semibold text-foreground">
                      {rev.reviewerName}
                    </span>
                    <span className="tabular-nums">
                      {new Intl.DateTimeFormat("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }).format(new Date(rev.createdAt))}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lower Section: "Mungkin Anda Juga Suka" (Mobile Horizontal Rail / Desktop 4-Col Grid) */}
      {product.relatedProducts.length > 0 && (
        <section className="w-full bg-background py-6 lg:py-[72px]">
          <div className="mx-auto w-full max-w-[1520px] px-4 lg:px-10 xl:px-12">
            {/* Mobile Section Header (< lg) */}
            <div className="mb-3 flex items-center justify-between gap-2 lg:hidden">
              <h2 className="font-display text-[17px] font-bold tracking-tight text-foreground">
                Mungkin Anda Juga Suka
              </h2>
              <Link
                href="/products"
                className="inline-flex min-h-[44px] items-center text-xs font-semibold text-primary hover:text-primary-hover"
              >
                Lihat Semua →
              </Link>
            </div>

            {/* Desktop Section Header (lg:, unchanged) */}
            <div className="mb-12 hidden items-end justify-between gap-4 lg:flex">
              <div className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold tracking-[0.12em] text-text-muted uppercase">
                  REKOMENDASI TERKURASI
                </span>
                <h2 className="font-display text-[30px] font-semibold leading-[1.2] tracking-[-0.015em] text-foreground">
                  Mungkin Anda Juga Suka
                </h2>
              </div>
              <Link
                href="/products"
                className="group inline-flex items-center gap-1 text-[15px] font-medium text-foreground transition-colors duration-150 hover:text-primary"
              >
                <span>Lihat semua</span>
                <ArrowRight
                  className="h-4 w-4 stroke-[1.5] transition-transform duration-150 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>

            {/* Horizontal Scroll Rail on Mobile | 4-Col Grid on Desktop */}
            <div className="no-scrollbar flex items-stretch gap-3 overflow-x-auto pb-1 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:pb-0">
              {product.relatedProducts.map((rel) => {
                const isStealDeal = Boolean(
                  rel.compareAtPrice && rel.compareAtPrice > rel.minPrice
                );
                return (
                  <article
                    key={rel.id}
                    className="group flex w-[164px] shrink-0 flex-col justify-between rounded-[8px] border border-border bg-background p-2.5 lg:h-full lg:w-auto lg:gap-4 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0"
                  >
                    <div className="flex flex-col lg:gap-4">
                      <Link
                        href={`/products/${rel.slug}`}
                        className="relative mb-2 aspect-square w-full overflow-hidden rounded-[6px] bg-surface lg:mb-0 lg:rounded-[8px] lg:border lg:border-border"
                      >
                        <SneakerImage
                          src={rel.primaryImageUrl}
                          alt={rel.name}
                          brandName={rel.brandName}
                          sku={rel.sku}
                          colorway={rel.colorway}
                          sizes="(max-width: 1024px) 164px, 25vw"
                        />
                        <span
                          className={`absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold leading-none lg:top-3 lg:left-3 lg:border-border lg:bg-background lg:text-[11px] ${
                            isStealDeal
                              ? "border-badge-deal-border bg-badge-deal-bg text-badge-deal-fg lg:text-badge-ready-fg"
                              : rel.hasReadyStock
                                ? "border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg"
                                : "border-badge-po-border bg-badge-po-bg text-badge-po-fg"
                          }`}
                        >
                          <span
                            className={`hidden h-1.5 w-1.5 rounded-full lg:inline-block ${
                              rel.hasReadyStock
                                ? "bg-badge-ready-fg"
                                : "bg-badge-po-fg"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="lg:hidden">
                            {isStealDeal
                              ? "Steal Deal"
                              : rel.hasReadyStock
                                ? "Ready Stock"
                                : "Pre-Order"}
                          </span>
                          <span className="hidden lg:inline">
                            {rel.hasReadyStock
                              ? "Ready Stock"
                              : `Pre-Order ${rel.minPoEtaDays ? `${rel.minPoEtaDays}–14 Hari` : "7–14 Hari"}`}
                          </span>
                        </span>
                      </Link>

                      <div className="flex flex-col lg:gap-1">
                        <p className="mb-1 text-[10px] font-semibold tracking-wider leading-none text-muted-foreground uppercase lg:hidden">
                          {rel.brandName}
                        </p>
                        <Link
                          href={`/products/${rel.slug}`}
                          className="mb-1 line-clamp-2 font-display text-[13px] font-semibold leading-snug text-foreground transition-colors hover:text-primary lg:mb-0 lg:line-clamp-1 lg:text-[15px]"
                        >
                          {rel.name}
                        </Link>
                        <span className="hidden text-[12px] text-text-muted tabular-nums lg:inline">
                          {rel.sku}
                        </span>
                        <span className="hidden pt-1 text-[15px] font-semibold text-foreground tabular-nums lg:inline">
                          {formatIDR(rel.minPrice)}
                        </span>
                      </div>
                    </div>

                    <p className="mt-1 text-[14px] font-bold text-foreground tabular-nums lg:hidden">
                      {formatIDR(rel.minPrice)}
                    </p>

                    <Link
                      href={`/products/${rel.slug}`}
                      className="hidden w-full items-center justify-center rounded-[4px] bg-secondary px-4 py-2.5 text-[12px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase transition-colors duration-200 hover:bg-primary hover:text-primary-foreground lg:inline-flex"
                    >
                      LIHAT UKURAN
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
