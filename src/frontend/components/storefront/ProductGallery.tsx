"use client";

import * as React from "react";
import Image from "next/image";
import { ImageOff, X, ZoomIn } from "lucide-react";
import type { ProductImageItem } from "@/shared/types/product";
import { cn } from "@/frontend/lib/utils";

interface ProductGalleryProps {
  productName: string;
  brandName: string;
  sku: string;
  images: ProductImageItem[];
}

interface GalleryPhoto {
  id: string;
  src: string;
  alt: string;
}

const MOCHA_EXTRA_ANGLES: GalleryPhoto[] = [
  {
    id: "mocha-medial",
    src: "/images/stitch/pdp-mocha-medial.webp",
    alt: "Air Jordan 1 Low Mocha tampak medial",
  },
  {
    id: "mocha-top",
    src: "/images/stitch/pdp-mocha-top.webp",
    alt: "Air Jordan 1 Low Mocha tampak atas",
  },
  {
    id: "mocha-outsole",
    src: "/images/stitch/pdp-mocha-outsole.webp",
    alt: "Air Jordan 1 Low Mocha tampak outsole",
  },
  {
    id: "mocha-heel",
    src: "/images/stitch/pdp-mocha-heel.webp",
    alt: "Air Jordan 1 Low Mocha tampak tumit dan box",
  },
];

export function ProductGallery({
  productName,
  sku,
  images,
}: ProductGalleryProps) {
  const photos: GalleryPhoto[] = React.useMemo(() => {
    const validImages = images
      .filter(
        (img) =>
          Boolean(img.url?.trim()) &&
          !img.url.includes("res.cloudinary.com/demo/image/upload/v1/solecraft/")
      )
      .map((img, idx) => ({
        id: img.id,
        src: img.url,
        alt: img.altText ?? `${productName} sudut ${idx + 1}`,
      }));

    if (
      sku === "CZ0790-102" &&
      validImages.length === 1 &&
      validImages[0].src.includes("pdp-mocha-side")
    ) {
      return [...validImages, ...MOCHA_EXTRA_ANGLES];
    }

    return validImages;
  }, [images, sku, productName]);

  const [activeIndex, setActiveIndex] = React.useState(0);
  const [failedIds, setFailedIds] = React.useState<Record<string, boolean>>({});
  const [zoomOpen, setZoomOpen] = React.useState(false);

  const activePhoto = photos[activeIndex] ?? photos[0] ?? null;
  const activeFailed = activePhoto ? Boolean(failedIds[activePhoto.id]) : true;

  React.useEffect(() => {
    if (!zoomOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [zoomOpen]);

  return (
    <div className="flex flex-col lg:col-span-7 lg:gap-4">
      {/* Primary 1:1 Studio Image Frame (Edge-to-Edge on Mobile, 8px Bordered on Desktop) */}
      <div className="relative aspect-square w-full overflow-hidden bg-surface lg:rounded-[8px] lg:border lg:border-border">
        {activePhoto && !activeFailed ? (
          <>
            <Image
              src={activePhoto.src}
              alt={activePhoto.alt}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 58vw"
              onError={() =>
                setFailedIds((prev) => ({ ...prev, [activePhoto.id]: true }))
              }
              className="object-cover"
            />

            {/* Zoom Button: Mobile top-right 44x44 touch target | Desktop bottom-right 40x40 */}
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Perbesar foto produk"
              className="absolute top-2.5 right-2.5 inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:top-auto lg:right-4 lg:bottom-4 lg:h-10 lg:w-10 lg:border lg:border-border lg:bg-background lg:text-foreground lg:transition-colors lg:duration-150 lg:hover:border-primary lg:hover:text-primary"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/90 text-foreground lg:h-auto lg:w-auto lg:border-0 lg:bg-transparent">
                <ZoomIn className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
              </span>
            </button>

            {/* Mobile Bottom-Right Image Counter Pill ("1 / N") */}
            {photos.length > 0 && (
              <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-foreground/75 px-2.5 py-1 text-[11px] font-medium leading-none text-background tabular-nums lg:hidden">
                {activeIndex + 1} / {photos.length}
              </span>
            )}
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-surface px-6 text-center text-muted-foreground">
            <ImageOff
              className="h-9 w-9 stroke-[1.5] opacity-70"
              aria-hidden="true"
            />
            <span className="text-sm font-medium">Foto belum tersedia</span>
          </div>
        )}
      </div>

      {/* Multi-Angle Thumbnail Strip: Horizontal 64x64 scroll on mobile | 5-col grid on desktop */}
      {photos.length > 1 && (
        <div className="border-b border-border bg-background px-4 py-3 lg:border-b-0 lg:bg-transparent lg:p-0">
          <div
            role="tablist"
            aria-label="Sudut foto produk"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible"
          >
            {photos.slice(0, 8).map((photo, index) => {
              const isSelected = index === activeIndex;
              const thumbFailed = Boolean(failedIds[photo.id]);
              return (
                <button
                  key={photo.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Lihat foto ${index + 1}: ${photo.alt}`}
                  className={cn(
                    "relative h-16 w-16 shrink-0 overflow-hidden rounded-[6px] bg-surface transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:aspect-square lg:h-auto lg:w-auto lg:rounded-[8px]",
                    index >= 5 && "lg:hidden",
                    isSelected
                      ? "border-2 border-primary"
                      : "border border-border hover:border-primary"
                  )}
                >
                  {thumbFailed ? (
                    <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                      <ImageOff
                        className="h-4 w-4 stroke-[1.5]"
                        aria-hidden="true"
                      />
                    </div>
                  ) : (
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes="(max-width: 1024px) 64px, 12vw"
                      onError={() =>
                        setFailedIds((prev) => ({ ...prev, [photo.id]: true }))
                      }
                      className="object-cover"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Lightbox Zoom Modal */}
      {zoomOpen && activePhoto && !activeFailed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Perbesar tampilan ${activePhoto.alt}`}
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/70 p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative aspect-square w-full max-w-3xl overflow-hidden rounded-[8px] border border-border bg-surface"
          >
            <Image
              src={activePhoto.src}
              alt={activePhoto.alt}
              fill
              sizes="90vw"
              className="object-contain"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Tutup pratinjau perbesaran"
              className="absolute top-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-foreground hover:border-primary hover:text-primary lg:top-4 lg:right-4 lg:h-10 lg:w-10"
            >
              <X className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
