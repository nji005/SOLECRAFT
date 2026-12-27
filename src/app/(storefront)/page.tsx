import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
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

  const resolveHeroImage = (url: string | null | undefined): string => {
    if (!url || url.includes("res.cloudinary.com/demo/")) {
      return "/images/stitch/hero-1.webp";
    }
    return url;
  };

  const defaultHeroSlides: HeroSlide[] = [
    {
      eyebrow: "ROTASI TERKURASI. KEASLIAN TERJAMIN.",
      titleLines: ["Langkah Lebih", "Tenang, Gaya", "Lebih Tajam"],
      subtitle:
        "Koleksi sneaker multi-brand pilihan yang diverifikasi keasliannya untuk kenyamanan harian dan gaya jalanan tak lekang waktu.",
      ctaLabel: "BELANJA SEKARANG",
      ctaHref: "/products",
      imageSrc: "/images/stitch/hero-1.webp",
      imageAlt:
        "Sneaker bernuansa earth-tone di atas batu travertine dan kayu oak hangat",
      scriptCaption: "Dirancang untuk Setiap Langkah",
    },
    {
      eyebrow: "ROTASI TERKURASI. KEASLIAN TERJAMIN.",
      titleLines: ["Ikon Earth-Tone,", "Terverifikasi", "Secara Fisik"],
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
          titleLines: banner.title
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean),
          subtitle:
            banner.subtitle?.trim() ||
            "Koleksi sneaker multi-brand pilihan yang diverifikasi keasliannya untuk kenyamanan harian dan gaya jalanan tak lekang waktu.",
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
      {/* 3. Full-Bleed Split Editorial Hero Carousel */}
      <HeroCarousel slides={heroSlides} metrics={heroMetrics} />

      {/* 4. Value Proposition Strip */}
      <section className="w-full border-b border-border bg-background">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 gap-6 px-6 py-8 sm:grid-cols-2 lg:grid-cols-4 lg:px-10 xl:px-12">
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

      {/* 5. Circular Brand & Category Strip */}
      <section id="categories" className="w-full bg-background py-[72px]">
        <div className="mx-auto w-full max-w-[1520px] px-6 lg:px-10 xl:px-12">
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

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-8">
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

      {/* 6. 2-Column Editorial Featured Collection Cards */}
      <section id="featured" className="w-full bg-background pb-[72px]">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 items-stretch gap-6 px-6 lg:grid-cols-2 lg:px-10 xl:px-12">
          {/* Promo Card 1 */}
          <article className="grid grid-cols-1 items-stretch overflow-hidden rounded-[6px] border border-border bg-surface sm:grid-cols-12">
            <div className="flex flex-col justify-between gap-6 p-8 sm:col-span-6">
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
            <div className="relative min-h-[240px] overflow-hidden sm:col-span-6">
              <Image
                src="/images/stitch/collection-neutral.webp"
                alt="Koleksi sneaker netral harian SoleCraft"
                fill
                sizes="(max-width: 1024px) 100vw, 25vw"
                className="object-cover"
              />
            </div>
          </article>

          {/* Promo Card 2 */}
          <article className="grid grid-cols-1 items-stretch overflow-hidden rounded-[6px] border border-border bg-surface sm:grid-cols-12">
            <div className="flex flex-col justify-between gap-6 p-8 sm:col-span-6">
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
            <div className="relative min-h-[240px] overflow-hidden sm:col-span-6">
              <Image
                src="/images/stitch/collection-running.webp"
                alt="Koleksi sneaker lari dan gaya hidup SoleCraft"
                fill
                sizes="(max-width: 1024px) 100vw, 25vw"
                className="object-cover"
              />
            </div>
          </article>
        </div>
      </section>

      {/* 7. 4-Column Bestsellers Product Grid (Live MySQL) */}
      <HomepageProductShowcase
        bestSellers={orderedBestSellers}
        newArrivals={data.newArrivals}
        stealDeals={data.stealDeals}
        wishlistedIds={wishlistIds}
      />

      {/* 8. 3-Column Brand Authenticity & Craft Story Block */}
      <section className="w-full bg-background pb-[72px]">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 items-stretch gap-6 px-6 lg:grid-cols-3 lg:px-10 xl:px-12">
          {/* Left Photo */}
          <div className="relative min-h-[380px] overflow-hidden rounded-[8px] border border-border bg-surface">
            <Image
              src="/images/stitch/story-legit-check.webp"
              alt="Detail inspeksi jahitan sneaker dan label box di meja autentikasi SoleCraft"
              fill
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="object-cover"
            />
          </div>

          {/* Middle Warm Alabaster Story Panel */}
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

          {/* Right Muted Taupe-Slate Authenticity Checklist Panel (#6A645D) */}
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

      {/* 9. 4-Column Centered Highlight Strip */}
      <section className="w-full border-y border-border bg-background py-12">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-2 gap-6 px-6 lg:grid-cols-4 lg:px-10 xl:px-12">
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

      {/* 10. Newsletter Banner */}
      <NewsletterBanner />
    </div>
  );
}
