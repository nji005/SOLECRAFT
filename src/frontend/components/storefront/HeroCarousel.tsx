"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export interface HeroSlide {
  eyebrow: string;
  titleLines: string[];
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageSrc: string;
  imageAlt: string;
  scriptCaption: string;
}

export interface HeroMetric {
  value: string;
  label: string;
}

interface HeroCarouselProps {
  slides: HeroSlide[];
  metrics?: HeroMetric[];
}

const DEFAULT_HERO_METRICS: HeroMetric[] = [
  { value: "100%", label: "Inspeksi Multi-Titik Legit Check" },
  { value: "Ready & PO", label: "Stok per Ukuran Transparan" },
  { value: "Midtrans", label: "Pembayaran Terenkripsi" },
];

export function HeroCarousel({
  slides,
  metrics = DEFAULT_HERO_METRICS,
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

  return (
    <section
      aria-label="Sorotan editorial utama"
      className="relative w-full overflow-hidden border-b border-border bg-background-alt"
    >
      {/* True Full-Bleed Edge-to-Edge Editorial Hero Stage */}
      <div className="relative flex min-h-[540px] w-full items-center lg:min-h-[620px]">
        {/* Full-Bleed Background Lifestyle Photography */}
        <Image
          key={resolvedImageSrc}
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

        {/* Warm Alabaster Left-to-Right Editorial Scrim Fade */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#F7F5F2] via-[#F7F5F2]/90 to-transparent"
        />

        {/* Wide Desktop Content Container (1520px) */}
        <div className="relative z-10 mx-auto grid w-full max-w-[1520px] grid-cols-1 items-center gap-6 px-6 py-14 lg:grid-cols-12 lg:px-10 lg:py-[72px] xl:px-12">
          {/* Left 6 Columns: Headline, Copy, CTA, Trust KPIs */}
          <div className="flex flex-col items-start gap-6 lg:col-span-6">
            <span className="text-[12px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {activeSlide.eyebrow}
            </span>

            <h1 className="font-display text-[38px] font-bold leading-[1.1] tracking-[-0.02em] text-foreground sm:text-[50px]">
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

            {/* 3-Column Factual Store Guarantees Row */}
            <div className="grid w-full grid-cols-3 gap-6 border-t border-border pt-4">
              {metrics.slice(0, 3).map((metric) => (
                <div key={metric.label} className="flex flex-col gap-1">
                  <span className="font-display text-[20px] font-semibold leading-[1.25] text-foreground tabular-nums sm:text-[22px]">
                    {metric.value}
                  </span>
                  <span className="text-[12px] text-muted-foreground">
                    {metric.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right 6 Columns: Handwritten Margin Accent + Carousel Controls */}
          <div className="flex flex-col items-end justify-between gap-8 lg:col-span-6 lg:min-h-[420px]">
            <p className="hidden -rotate-3 rounded-[4px] bg-background-alt/75 px-4 py-1 font-editorial text-[20px] leading-[1.2] text-foreground lg:block">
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
