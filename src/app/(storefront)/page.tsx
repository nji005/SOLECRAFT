import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Clock,
  Globe,
  Lock,
  PackageCheck,
  RefreshCw,
  Ruler,
  SearchCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { getHomepageData } from "@/server/services/product.service";
import { getUserWishlistIdsAction } from "@/app/actions/wishlist.actions";
import {
  HeroCarousel,
  type HeroMetric,
  type HeroSlide,
  type HeroSpotlightProduct,
} from "@/frontend/components/storefront/HeroCarousel";
import { HomepageProductShowcase } from "@/frontend/components/storefront/HomepageProductShowcase";
import { NewsletterBanner } from "@/frontend/components/storefront/NewsletterBanner";

export const dynamic = "force-dynamic";

const VALUE_PROPS = [
  {
    icon: ShieldCheck,
    title: "100% Original",
    subtitle: "Inspeksi multi-titik Legit Check",
  },
  {
    icon: Truck,
    title: "Gratis Ongkir",
    subtitle: "Pesanan di atas Rp 2.000.000",
  },
  {
    icon: RefreshCw,
    title: "Tukar Ukuran Mudah",
    subtitle: "Gratis tukar dalam 7 hari",
  },
  {
    icon: Lock,
    title: "Pembayaran Aman Midtrans",
    subtitle: "QRIS, Virtual Account & GoPay",
  },
];

const MOBILE_BRAND_RAIL = [
  {
    label: "Jordan",
    href: "/products?brand=jordan",
    image: "/images/stitch/cat-jordan.webp",
    accent: false,
  },
  {
    label: "Nike",
    href: "/products?brand=nike",
    image: "/images/stitch/cat-nike.webp",
    accent: false,
  },
  {
    label: "New Balance",
    href: "/products?brand=new-balance",
    image: "/images/stitch/cat-new-balance.webp",
    accent: false,
  },
  {
    label: "Adidas",
    href: "/products?brand=adidas",
    image: "/images/stitch/cat-adidas.webp",
    accent: false,
  },
  {
    label: "ASICS",
    href: "/products?brand=asics",
    image: "/images/stitch/cat-asics.webp",
    accent: false,
  },
  {
    label: "Steal Deal",
    href: "/collections/steal-deal",
    image: "/images/stitch/cat-steal-deal.webp",
    accent: true,
  },
];

const ROTATION_CATEGORIES = [
  { label: "Nike", href: "/products?brand=nike", image: "/images/stitch/cat-nike.webp" },
  { label: "Air Jordan", href: "/products?brand=jordan", image: "/images/stitch/cat-jordan.webp" },
  { label: "Adidas", href: "/products?brand=adidas", image: "/images/stitch/cat-adidas.webp" },
  { label: "New Balance", href: "/products?brand=new-balance", image: "/images/stitch/cat-new-balance.webp" },
  { label: "ASICS", href: "/products?brand=asics", image: "/images/stitch/cat-asics.webp" },
  { label: "Lari", href: "/products?category=990-2002r", image: "/images/stitch/cat-running.webp" },
  { label: "Kasual", href: "/products?category=dunk", image: "/images/stitch/cat-lifestyle.webp" },
  { label: "Steal Deal", href: "/collections/steal-deal", image: "/images/stitch/cat-steal-deal.webp" },
];

const HIGHLIGHTS = [
  {
    icon: BadgeCheck,
    title: "Inspeksi Multi-Titik Legit Check",
    subtitle: "Verifikasi jahitan, UV & label box",
  },
  {
    icon: Clock,
    title: "Ready Stock & Pre-Order",
    subtitle: "Estimasi pengiriman transparan sejak awal",
  },
  {
    icon: Ruler,
    title: "Harga per Ukuran",
    subtitle: "Tarif IDR transparan sesuai ukuran",
  },
  {
    icon: Lock,
    title: "Pembayaran Aman Midtrans",
    subtitle: "QRIS, Virtual Account & GoPay",
  },
];

export default async function StorefrontHomePage() {
  const [data, wishlistIds] = await Promise.all([
    getHomepageData(),
    getUserWishlistIdsAction(),
  ]);

  const priorityOrder = ["CZ0790-102", "BB550WT1", "B75806", "1201A019-108"];
  const orderedBestSellers = [...data.bestSellers].sort((a, b) => {
    const idxA = priorityOrder.indexOf(a.sku);
    const idxB = priorityOrder.indexOf(b.sku);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return 0;
  });

  const spotlightSource = orderedBestSellers[0] ?? data.newArrivals[0] ?? null;
  const spotlightProduct: HeroSpotlightProduct | null = spotlightSource
    ? {
        name: spotlightSource.name,
        slug: spotlightSource.slug,
        sku: spotlightSource.sku,
        minPrice: spotlightSource.minPrice,
        hasReadyStock: spotlightSource.hasReadyStock,
      }
    : null;

  const resolveHeroImage = (url: string | null | undefined): string => {
    if (!url || url.includes("res.cloudinary.com/demo/")) {
      return "/images/stitch/hero-1.webp";
    }
    return url;
  };

  const defaultHeroSlides: HeroSlide[] = [
    {
      eyebrow: "ROTASI TERKURASI. KEASLIAN TERJAMIN.",
      mobileBadge: "KURASI AUTENTIK",
      mobileScriptCaption: "Koleksi pilihan minggu ini",
      mobileCtaLabel: "Jelajahi Koleksi →",
      titleLines: ["Ikon Earth-Tone,", "Terverifikasi", "Tangan"],
      subtitle:
        "Harga transparan per ukuran EU. Ready Stock & Pre-Order dengan inspeksi keaslian menyeluruh.",
      ctaLabel: "BELANJA SEKARANG",
      ctaHref: "/products",
      imageSrc: "/images/stitch/hero-1.webp",
      imageAlt:
        "Sneaker bernuansa earth-tone di atas batu travertine dan kayu oak hangat",
      scriptCaption: "Dirancang untuk Setiap Langkah",
    },
    {
      eyebrow: "ROTASI TERKURASI. KEASLIAN TERJAMIN.",
      mobileBadge: "RILISAN TERBARU",
      mobileScriptCaption: "Siluet terbaru siap rotasi",
      mobileCtaLabel: "Lihat Terbaru →",
      titleLines: ["Langkah Lebih", "Tenang, Gaya", "Lebih Tajam"],
      subtitle:
        "Siluet Ready Stock dan Pre-Order dari Nike, Air Jordan, New Balance, hingga ASICS—lolos Legit Check di Jakarta.",
      ctaLabel: "BELANJA SEKARANG",
      ctaHref: "/products?sort=newest",
      imageSrc: "/images/stitch/hero-1.webp",
      imageAlt:
        "Sneaker bernuansa earth-tone di atas batu travertine dan kayu oak hangat",
      scriptCaption: "Dirancang untuk Setiap Langkah",
    },
    {
      eyebrow: data.promoBanner?.badgeText ?? "STEAL DEAL & RILISAN TERKURASI",
      mobileBadge: "STEAL DEAL",
      mobileScriptCaption: "Harga spesial terbatas",
      mobileCtaLabel: "Lihat Steal Deal →",
      titleLines: ["Kualitas Tenang", "untuk Rotasi", "Harian Anda"],
      subtitle:
        "Harga IDR transparan sesuai ukuran dengan jaminan tukar ukuran 7 hari dan pengiriman berasuransi ke seluruh Indonesia.",
      ctaLabel: "LIHAT STEAL DEAL",
      ctaHref: "/collections/steal-deal",
      imageSrc: "/images/stitch/hero-1.webp",
      imageAlt:
        "Sneaker bernuansa earth-tone di atas batu travertine dan kayu oak hangat",
      scriptCaption: "Dirancang untuk Setiap Langkah",
    },
  ];

  const heroSlides: HeroSlide[] =
    data.heroBanners.length > 0
      ? data.heroBanners.map((banner) => ({
          eyebrow:
            banner.badgeText?.trim() || "ROTASI TERKURASI. KEASLIAN TERJAMIN.",
          mobileBadge: banner.badgeText?.trim() || "KURASI AUTENTIK",
          mobileScriptCaption: "Koleksi pilihan minggu ini",
          mobileCtaLabel: banner.ctaLabel?.trim()
            ? `${banner.ctaLabel.trim()} →`
            : "Jelajahi Koleksi →",
          titleLines: banner.title
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean),
          subtitle:
            banner.subtitle?.trim() ||
            "Harga transparan per ukuran EU. Ready Stock & Pre-Order dengan inspeksi keaslian menyeluruh.",
          ctaLabel: banner.ctaLabel?.trim() || "BELANJA SEKARANG",
          ctaHref: banner.ctaHref?.trim() || "/products",
          imageSrc: resolveHeroImage(banner.imageUrl),
          imageAlt: banner.title,
          scriptCaption: "Dirancang untuk Setiap Langkah",
        }))
      : defaultHeroSlides;

  const heroMetrics: HeroMetric[] = [
    {
      value: `${data.brands.length} Brand`,
      label: "Katalog Multi-Brand Terkurasi",
    },
    {
      value: "Legit Check",
      label: "Verifikasi Keaslian Multi-Titik",
    },
    {
      value: "Midtrans",
      label: "Proteksi Pembayaran Terenkripsi",
    },
  ];

  return (
    <div className="bg-background text-foreground">
      {/* 1. Full-Bleed Editorial Hero Carousel (Mobile 490px + Desktop 620px) */}
      <HeroCarousel
        slides={heroSlides}
        metrics={heroMetrics}
        spotlightProduct={spotlightProduct}
      />

      {/* 2A. Mobile 3-Column Guarantee Strip (< lg, #F7F5F2 with 1px dividers) */}
      <section
        aria-label="Jaminan Belanja"
        className="border-b border-border bg-background-alt py-4 lg:hidden"
      >
        <div className="grid grid-cols-3 divide-x divide-border">
          <div className="flex flex-col items-center justify-center gap-1 px-1 text-center">
            <ShieldCheck
              className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium leading-tight text-foreground">
              100% Legit Check
            </span>
          </div>
          <div className="flex flex-col items-center justify-center gap-1 px-1 text-center">
            <PackageCheck
              className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium leading-tight text-foreground">
              Ready Stock &amp; PO
            </span>
          </div>
          <div className="flex flex-col items-center justify-center gap-1 px-1 text-center">
            <Lock
              className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium leading-tight text-foreground">
              Midtrans Aman
            </span>
          </div>
        </div>
      </section>

      {/* 2B. Desktop 4-Column Value Proposition Strip (lg:, unchanged) */}
      <section className="hidden w-full border-b border-border bg-background lg:block">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-4 gap-6 px-10 py-8 xl:px-12">
          {VALUE_PROPS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-primary">
                  <Icon className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[15px] font-semibold leading-[1.4] text-foreground">
                    {item.title}
                  </span>
                  <span className="text-[12px] text-muted-foreground">
                    {item.subtitle}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3A. Mobile Horizontal Brand Rail (< lg, 104px square cards on #F4F1EC) */}
      <section
        aria-labelledby="mobile-brand-heading"
        className="border-b border-border bg-background py-7 lg:hidden"
      >
        <div className="mb-4 flex items-end justify-between gap-2 px-4">
          <div>
            <p className="mb-1 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
              KATEGORI PILIHAN
            </p>
            <h2
              id="mobile-brand-heading"
              className="font-display text-[19px] font-semibold leading-snug text-foreground"
            >
              Belanja Berdasarkan Brand
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 py-2 text-xs font-semibold text-primary hover:text-primary-hover"
          >
            <span>Lihat Semua →</span>
          </Link>
        </div>

        <div className="no-scrollbar flex items-start gap-2.5 overflow-x-auto px-4">
          {MOBILE_BRAND_RAIL.map((brand) => (
            <Link
              key={brand.label}
              href={brand.href}
              className="group flex w-[104px] shrink-0 flex-col gap-1.5 rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="relative h-[104px] w-[104px] overflow-hidden rounded-[6px] border border-border bg-surface">
                <Image
                  src={brand.image}
                  alt={`Koleksi ${brand.label}`}
                  fill
                  sizes="104px"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <span
                className={
                  brand.accent
                    ? "text-center text-xs font-medium text-destructive"
                    : "text-center text-xs font-medium text-foreground"
                }
              >
                {brand.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3B. Desktop Circular Brand & Category Strip (lg:, unchanged) */}
      <section id="categories" className="hidden w-full bg-background py-[72px] lg:block">
        <div className="mx-auto w-full max-w-[1520px] px-10 xl:px-12">
          <div className="mb-12 flex items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold tracking-[0.12em] text-text-muted uppercase">
                JELAJAHI KATEGORI
              </span>
              <h2 className="font-display text-[30px] font-semibold leading-[1.2] tracking-[-0.015em] text-foreground">
                Temukan Sneaker untuk Setiap Rotasi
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

          <div className="grid grid-cols-8 gap-6">
            {ROTATION_CATEGORIES.map((cat) => (
              <Link
                key={cat.label}
                href={cat.href}
                className="group flex flex-col items-center gap-4 rounded-[8px] p-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border border-border bg-surface xl:h-32 xl:w-32">
                  <Image
                    src={cat.image}
                    alt={`${cat.label} sneakers`}
                    fill
                    sizes="112px"
                    className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <span className="text-[15px] font-medium text-foreground transition-colors duration-150 group-hover:text-primary">
                  {cat.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Desktop 2-Column Editorial Featured Collection Cards (lg:, unchanged) */}
      <section id="featured" className="hidden w-full bg-background pb-[72px] lg:block">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-2 items-stretch gap-6 px-10 xl:px-12">
          {/* Promo Card 1 */}
          <article className="grid grid-cols-12 items-stretch overflow-hidden rounded-[6px] border border-border bg-surface">
            <div className="col-span-6 flex flex-col justify-between gap-6 p-8">
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  KOLEKSI UNGGULAN
                </span>
                <h3 className="font-display text-[22px] font-semibold leading-[1.25] text-foreground">
                  Sneaker Netral untuk Harian
                </h3>
                <p className="text-[15px] leading-[1.6] text-muted-foreground">
                  Air Jordan 1, New Balance 550 &amp; Adidas Samba terkurasi
                  dalam palet warna netral yang tak lekang waktu.
                </p>
              </div>
              <div>
                <Link
                  href="/products?sort=bestseller"
                  className="group inline-flex items-center justify-center gap-2 rounded-[4px] bg-primary px-6 py-2.5 text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors duration-150 hover:bg-primary-hover"
                >
                  <span>JELAJAHI</span>
                  <ArrowRight
                    className="h-4 w-4 stroke-[1.5] transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
            <div className="relative col-span-6 min-h-[240px] overflow-hidden">
              <Image
                src="/images/stitch/collection-neutral.webp"
                alt="Koleksi sneaker netral harian SoleCraft"
                fill
                sizes="25vw"
                className="object-cover"
              />
            </div>
          </article>

          {/* Promo Card 2 */}
          <article className="grid grid-cols-12 items-stretch overflow-hidden rounded-[6px] border border-border bg-surface">
            <div className="col-span-6 flex flex-col justify-between gap-6 p-8">
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  PERFORMA &amp; GAYA HIDUP
                </span>
                <h3 className="font-display text-[22px] font-semibold leading-[1.25] text-foreground">
                  Empuk. Serbaguna. Siap Melangkah.
                </h3>
                <p className="text-[15px] leading-[1.6] text-muted-foreground">
                  Siluet lari ringan dan kasual nyaman yang dirancang untuk
                  aktivitas kota seharian penuh.
                </p>
              </div>
              <div>
                <Link
                  href="/products?category=gel-series"
                  className="group inline-flex items-center justify-center gap-2 rounded-[4px] bg-primary px-6 py-2.5 text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors duration-150 hover:bg-primary-hover"
                >
                  <span>BELANJA SNEAKER LARI</span>
                  <ArrowRight
                    className="h-4 w-4 stroke-[1.5] transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
            <div className="relative col-span-6 min-h-[240px] overflow-hidden">
              <Image
                src="/images/stitch/collection-running.webp"
                alt="Koleksi sneaker lari dan gaya hidup SoleCraft"
                fill
                sizes="25vw"
                className="object-cover"
              />
            </div>
          </article>
        </div>
      </section>

      {/* 5. Bestsellers / Newest / Steal Deal Product Grid (2-col mobile, 4-col desktop) */}
      <HomepageProductShowcase
        bestSellers={orderedBestSellers}
        newArrivals={data.newArrivals}
        stealDeals={data.stealDeals}
        wishlistedIds={wishlistIds}
      />

      {/* 6A. Mobile Standar Inspeksi & Keaslian Stacked Split Card (< lg) */}
      <section
        aria-labelledby="mobile-auth-heading"
        className="border-b border-border bg-background px-4 py-8 lg:hidden"
      >
        <div className="overflow-hidden rounded-[8px] border border-border">
          <div className="relative aspect-video w-full bg-surface">
            <Image
              src="/images/stitch/story-legit-check.webp"
              alt="Proses inspeksi keaslian sneaker oleh tim ahli SoleCraft"
              fill
              sizes="100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col gap-3 bg-surface-dark p-5 text-white">
            <div>
              <p className="mb-1 text-[10px] font-semibold tracking-widest text-white/90 uppercase">
                JAMINAN KEASLIAN
              </p>
              <h2
                id="mobile-auth-heading"
                className="font-display text-[19px] font-semibold leading-snug text-white"
              >
                Standar Inspeksi SoleCraft
              </h2>
            </div>
            <ul className="flex flex-col gap-2 text-sm text-white">
              {[
                "Pemeriksaan Jahitan & Material",
                "Inspeksi Label Box & Sinar UV",
                "Verifikasi Nomor SKU Resmi",
                "Garansi Uang Kembali 100%",
              ].map((point) => (
                <li key={point} className="flex items-center gap-2">
                  <Check
                    className="h-4 w-4 shrink-0 stroke-[1.5]"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/authenticity"
              className="mt-1 flex min-h-[44px] w-full items-center justify-center rounded-[4px] border border-white/60 px-4 text-sm font-medium text-white transition-colors duration-150 hover:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Pelajari Proses Legit Check
            </Link>
          </div>
        </div>
      </section>

      {/* 6B. Desktop 3-Column Brand Authenticity & Craft Story Block (lg:, unchanged) */}
      <section className="hidden w-full bg-background pb-[72px] lg:block">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-3 items-stretch gap-6 px-10 xl:px-12">
          <div className="relative min-h-[380px] overflow-hidden rounded-[8px] border border-border bg-surface">
            <Image
              src="/images/stitch/story-legit-check.webp"
              alt="Detail inspeksi jahitan sneaker dan label box di meja autentikasi SoleCraft"
              fill
              sizes="33vw"
              className="object-cover"
            />
          </div>

          <div className="flex flex-col justify-between gap-6 rounded-[8px] border border-border bg-background-alt p-8">
            <div className="flex flex-col gap-4">
              <span className="text-[12px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                CARA LEBIH PASTI UNTUK MENGKOLEKSI
              </span>
              <h2 className="font-display text-[30px] font-semibold leading-[1.2] tracking-[-0.015em] text-foreground">
                Sneaker Terkurasi untuk Rotasi Modern
              </h2>
              <p className="text-[15px] leading-[1.6] text-muted-foreground">
                Setiap pasang sneaker di SoleCraft berasal dari mitra global
                terverifikasi dan diperiksa secara langsung di Jakarta sebelum
                dikirim ke pintu rumah Anda.
              </p>
            </div>
            <div>
              <Link
                href="/authenticity"
                className="group inline-flex items-center justify-center gap-2 rounded-[4px] bg-primary px-6 py-4 text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors duration-150 hover:bg-primary-hover"
              >
                <span>CERITA KAMI</span>
                <ArrowRight
                  className="h-4 w-4 stroke-[1.5] transition-transform duration-150 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-6 rounded-[8px] bg-surface-dark p-8 text-background">
            <h3 className="font-display text-[22px] font-semibold leading-[1.25] text-background">
              100% Legit Check di Setiap Pasang
            </h3>
            <ul className="flex flex-col gap-4">
              {[
                { icon: SearchCheck, label: "Inspeksi Multi-Titik" },
                { icon: PackageCheck, label: "Box & Kelengkapan Original" },
                { icon: Globe, label: "Mitra Global Terverifikasi" },
                { icon: ShieldCheck, label: "Perlindungan Pembeli Penuh" },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <li key={row.label} className="flex items-center gap-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-background">
                      <Icon className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                    </span>
                    <span className="text-[15px] text-background">
                      {row.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* 7. Desktop 4-Column Centered Highlight Strip (lg:, unchanged) */}
      <section className="hidden w-full border-y border-border bg-background py-12 lg:block">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-4 gap-6 px-10 xl:px-12">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col items-center gap-2 text-center"
              >
                <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-full bg-surface text-primary">
                  <Icon className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
                </div>
                <h3 className="font-display text-[15px] font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="text-[12px] text-muted-foreground">
                  {item.subtitle}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Newsletter Banner (Mobile Stacked + Desktop 12-Col Split) */}
      <NewsletterBanner />
    </div>
  );
}
