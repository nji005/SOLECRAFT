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
    return { title: "Sneaker Not Found" };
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
    <div className="bg-background text-foreground">
      {/* Breadcrumb Strip */}
      <div className="w-full border-b border-border bg-background">
        <div className="mx-auto w-full max-w-[1520px] px-6 py-4 lg:px-10 xl:px-12">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground"
          >
            <Link href="/" className="transition-colors hover:text-primary">
              Beranda
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/products?brand=${product.brand.slug}`}
              className="transition-colors hover:text-primary"
            >
              {product.brand.name}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-foreground">
              {product.name}
            </span>
          </nav>
        </div>
      </div>

      {/* Main 2-Column Product Hero (58% Gallery / 42% Sticky Purchase Panel) */}
      <section className="w-full border-b border-border bg-background py-12">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 items-start gap-10 px-6 lg:grid-cols-12 lg:gap-12 lg:px-10 xl:px-12">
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

      {/* Verified Buyer Reviews Section */}
      <section
        id="ulasan-pembeli"
        className="w-full border-b border-border bg-background-alt py-14"
      >
        <div className="mx-auto w-full max-w-[1520px] px-6 lg:px-10 xl:px-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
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
            <div className="rounded-[8px] border border-border bg-background p-8 text-center">
              <p className="text-sm font-medium text-foreground">
                Belum ada ulasan untuk sepatu ini.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Ulasan hanya dapat ditulis oleh pembeli yang pesanannya telah
                berstatus selesai diterima.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {product.reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="flex flex-col justify-between gap-4 rounded-[8px] border border-border bg-background p-6"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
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
                      <span className="rounded-full border border-badge-ready-border bg-badge-ready-bg px-2 py-0.5 text-[10px] font-semibold text-badge-ready-fg">
                        Pembeli Terverifikasi
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-foreground">
                      {rev.comment}
                    </p>
                    {rev.photoUrl && /^https?:\/\//i.test(rev.photoUrl) && (
                      <a
                        href={rev.photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-24 overflow-hidden rounded-[6px] border border-border bg-surface transition-opacity hover:opacity-90"
                      >
                        <div className="relative aspect-square w-24">
                          <SneakerImage
                            src={rev.photoUrl}
                            alt={`Foto ulasan oleh ${rev.reviewerName}`}
                            sizes="96px"
                          />
                        </div>
                      </a>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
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

      {/* Lower Section: "You May Also Like" 4-Column Related Sneakers */}
      {product.relatedProducts.length > 0 && (
        <section className="w-full bg-background py-[72px]">
          <div className="mx-auto w-full max-w-[1520px] px-6 lg:px-10 xl:px-12">
            <div className="mb-12 flex items-end justify-between gap-4">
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

            <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {product.relatedProducts.map((rel) => (
                <article
                  key={rel.id}
                  className="group flex h-full flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-4">
                    <Link
                      href={`/products/${rel.slug}`}
                      className="relative aspect-square w-full overflow-hidden rounded-[8px] border border-border bg-surface"
                    >
                      <SneakerImage
                        src={rel.primaryImageUrl}
                        alt={rel.name}
                        brandName={rel.brandName}
                        sku={rel.sku}
                        colorway={rel.colorway}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      />
                      <span
                        className={`absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-1 text-[11px] font-semibold leading-none ${
                          rel.hasReadyStock
                            ? "text-badge-ready-fg"
                            : "text-badge-po-fg"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            rel.hasReadyStock
                              ? "bg-badge-ready-fg"
                              : "bg-badge-po-fg"
                          }`}
                          aria-hidden="true"
                        />
                        {rel.hasReadyStock
                          ? "Ready Stock"
                          : `Pre-Order ${rel.minPoEtaDays ? `${rel.minPoEtaDays}–14 Days` : "7–14 Days"}`}
                      </span>
                    </Link>

                    <div className="flex flex-col gap-1">
                      <Link
                        href={`/products/${rel.slug}`}
                        className="line-clamp-1 font-display text-[15px] font-semibold text-foreground transition-colors hover:text-primary"
                      >
                        {rel.name}
                      </Link>
                      <span className="text-[12px] text-text-muted tabular-nums">
                        {rel.sku}
                      </span>
                      <span className="pt-1 text-[15px] font-semibold text-foreground tabular-nums">
                        {formatIDR(rel.minPrice)}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/products/${rel.slug}`}
                    className="inline-flex w-full items-center justify-center rounded-[4px] bg-secondary px-4 py-2.5 text-[12px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase transition-colors duration-200 hover:bg-primary hover:text-primary-foreground"
                  >
                    LIHAT UKURAN
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
