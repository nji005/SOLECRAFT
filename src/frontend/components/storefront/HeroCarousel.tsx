"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { formatIDR } from "@/shared/utils/format-currency";

export interface HeroSlide {
  eyebrow: string;
  titleLines: string[];
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageSrc: string;
  imageAlt: string;
  scriptCaption: string;
  mobileBadge?: string;
  mobileScriptCaption?: string;
  mobileCtaLabel?: string;
}

export interface HeroMetric {
  value: string;
  label: string;
}

export interface HeroSpotlightProduct {
  name: string;
  slug: string;
  sku: string;
  minPrice: number;
  hasReadyStock: boolean;
}

interface HeroCarouselProps {
  slides: HeroSlide[];
  metrics?: HeroMetric[];
  spotlightProduct?: HeroSpotlightProduct | null;
}

const DEFAULT_HERO_METRICS: HeroMetric[] = [
  { value: "100%", label: "Inspeksi Multi-Titik Legit Check" },
  { value: "Ready & PO", label: "Stok per Ukuran Transparan" },
  { value: "Midtrans", label: "Pembayaran Terenkripsi" },
];

export function HeroCarousel({
  slides,
  metrics = DEFAULT_HERO_METRICS,
  spotlightProduct = null,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [failedSrcs, setFailedSrcs] = React.useState<Record<string, boolean>>(
    {}
  );
  const total = slides.length;
  const safeIndex = total > 0 ? activeIndex % total : 0;
  const activeSlide = slides[safeIndex] ?? slides[0];

  function handlePrev() {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % total);
  }

  if (!activeSlide) return null;

  const resolvedImageSrc = failedSrcs[activeSlide.imageSrc]
    ? "/images/stitch/hero-1.webp"
    : activeSlide.imageSrc;
  const formattedCurrent = String(safeIndex + 1).padStart(2, "0");
  const formattedTotal = String(total).padStart(2, "0");
  const mobileHeadline = activeSlide.titleLines.join(" ");

  return (
    <section
      aria-label="Sorotan editorial utama"
      className="relative w-full overflow-hidden border-b border-border bg-foreground lg:bg-background-alt"
    >
      {/* =====================================================================
          MOBILE FULL-BLEED EDITORIAL HERO (< lg, Exact Stitch 490px Spec)
         ===================================================================== */}
      <div className="relative h-[490px] w-full overflow-hidden bg-foreground lg:hidden">
        <Image
          key={`mobile-${resolvedImageSrc}`}
          src={resolvedImageSrc}
          alt={activeSlide.imageAlt}
          fill
          priority
          sizes="100vw"
          onError={() => {
            if (activeSlide.imageSrc !== "/images/stitch/hero-1.webp") {
              setFailedSrcs((prev) => ({
                ...prev,
                [activeSlide.imageSrc]: true,
              }));
            }
          }}
          className="object-cover object-center"
        />

        {/* Bottom-Up Warm Charcoal Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(31,29,26,0.94) 0%, rgba(31,29,26,0.78) 48%, rgba(31,29,26,0.22) 80%, rgba(31,29,26,0.35) 100%)",
          }}
        />

        {/* Overlay Content Stack */}
        <div className="relative z-10 flex h-full flex-col justify-between p-4 pb-6">
          {/* Top Overlay Row: Pill + Counter + Progress Dashes */}
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full border border-white/30 bg-foreground/70 px-2.5 py-1 text-[10px] font-semibold tracking-widest text-white uppercase leading-none">
              {activeSlide.mobileBadge ?? "KURASI AUTENTIK"}
            </span>

            <button
              type="button"
              onClick={handleNext}
              aria-label={`Ganti slide hero (${formattedCurrent} dari ${formattedTotal})`}
              className="inline-flex min-h-[32px] items-center gap-2 rounded-full bg-foreground/65 px-2.5 py-1 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="text-[11px] font-medium leading-none tabular-nums">
                {formattedCurrent} / {formattedTotal}
              </span>
              <span className="flex items-center gap-1" aria-hidden="true">
                {slides.map((_, idx) => (
                  <span
                    key={idx}
                    className={
                      idx === safeIndex
                        ? "h-[1.5px] w-4 bg-white transition-all"
                        : "h-[1.5px] w-3 bg-white/40 transition-all"
                    }
                  />
                ))}
              </span>
            </button>
          </div>

          {/* Bottom Editorial Content */}
          <div className="flex flex-col">
            <p className="mb-1 font-editorial text-[18px] leading-snug text-white">
              {activeSlide.mobileScriptCaption ?? "Koleksi pilihan minggu ini"}
            </p>
            <h1 className="mb-2 font-display text-[28px] font-bold leading-tight tracking-tight text-white text-balance">
              {mobileHeadline}
            </h1>
            <p className="mb-4 line-clamp-2 text-[13px] leading-relaxed text-surface/95 text-pretty">
              {activeSlide.subtitle}
            </p>

            {/* Horizontal 2-CTA Action Row (NOT stacked full-width) */}
            <div className="mb-3.5 flex items-center gap-2.5">
              <Link
                href={activeSlide.ctaHref}
                className="inline-flex h-11 items-center justify-center rounded-[4px] bg-primary px-5 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-foreground"
              >
                {activeSlide.mobileCtaLabel ?? "Jelajahi Koleksi →"}
              </Link>
              <Link
                href="/collections/steal-deal"
                className="inline-flex h-11 items-center justify-center rounded-[4px] border border-white/45 px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-foreground"
              >
                Steal Deal
              </Link>
            </div>

            {/* Compact Shoppable Spotlight Strip (Live DB Product) */}
            {spotlightProduct && (
              <Link
                href={`/products/${spotlightProduct.slug}`}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[6px] p-2.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                style={{
                  background: "rgba(31,29,26,0.72)",
                  border: "1px solid rgba(255,255,255,0.22)",
                }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-secondary"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold leading-tight text-white">
                      {spotlightProduct.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] leading-tight text-secondary tabular-nums">
                      {spotlightProduct.sku} ·{" "}
                      {spotlightProduct.hasReadyStock
                        ? "Ready Stock"
                        : "Pre-Order"}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[12px] font-bold text-white tabular-nums">
                  {formatIDR(spotlightProduct.minPrice)} →
                </span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          DESKTOP FULL-BLEED EDITORIAL HERO (lg:, Unchanged)
         ===================================================================== */}
      <div className="relative hidden min-h-[620px] w-full items-center lg:flex">
        <Image
          key={`desktop-${resolvedImageSrc}`}
          src={resolvedImageSrc}
          alt={activeSlide.imageAlt}
          fill
          priority
          sizes="100vw"
          onError={() => {
            if (activeSlide.imageSrc !== "/images/stitch/hero-1.webp") {
              setFailedSrcs((prev) => ({
                ...prev,
                [activeSlide.imageSrc]: true,
              }));
            }
          }}
          className="object-cover object-center"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#F7F5F2] via-[#F7F5F2]/90 to-transparent"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1520px] grid-cols-12 items-center gap-6 px-10 py-[72px] xl:px-12">
          <div className="col-span-6 flex flex-col items-start gap-6">
            <span className="text-[12px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {activeSlide.eyebrow}
            </span>

            <h1 className="font-display text-[50px] font-bold leading-[1.1] tracking-[-0.02em] text-foreground">
              {activeSlide.titleLines.map((line, i) => (
                <React.Fragment key={line}>
                  {line}
                  {i < activeSlide.titleLines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </h1>

            <p className="max-w-md text-[15px] leading-[1.6] text-muted-foreground">
              {activeSlide.subtitle}
            </p>

            <Link
              href={activeSlide.ctaHref}
              className="group inline-flex items-center justify-center gap-2 rounded-[4px] bg-primary px-6 py-4 text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span>{activeSlide.ctaLabel}</span>
              <ArrowRight
                className="h-4 w-4 stroke-[1.5] transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>

            <div className="grid w-full grid-cols-3 gap-6 border-t border-border pt-4">
              {metrics.slice(0, 3).map((metric) => (
                <div key={metric.label} className="flex flex-col gap-1">
                  <span className="font-display text-[22px] font-semibold leading-[1.25] text-foreground tabular-nums">
                    {metric.value}
                  </span>
                  <span className="text-[12px] text-muted-foreground">
                    {metric.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-6 flex min-h-[420px] flex-col items-end justify-between gap-8">
            <p className="-rotate-3 rounded-[4px] bg-background-alt/75 px-4 py-1 font-editorial text-[20px] leading-[1.2] text-foreground">
              {activeSlide.scriptCaption}
            </p>

            <div className="flex items-center gap-4 rounded-full border border-border bg-background/90 px-4 py-1.5 shadow-[0_2px_8px_rgba(31,29,26,0.08)]">
              <span className="text-[12px] font-semibold tracking-[0.12em] text-foreground tabular-nums">
                {formattedCurrent} / {formattedTotal}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Slide hero sebelumnya"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-transparent text-foreground transition-colors duration-150 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <ArrowLeft className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Slide hero berikutnya"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-[0_2px_8px_rgba(31,29,26,0.08)] transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
