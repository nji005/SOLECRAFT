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
    alt: "Air Jordan 1 Low Mocha medial inner view",
  },
  {
    id: "mocha-top",
    src: "/images/stitch/pdp-mocha-top.webp",
    alt: "Air Jordan 1 Low Mocha top-down view",
  },
  {
    id: "mocha-outsole",
    src: "/images/stitch/pdp-mocha-outsole.webp",
    alt: "Air Jordan 1 Low Mocha outsole tread view",
  },
  {
    id: "mocha-heel",
    src: "/images/stitch/pdp-mocha-heel.webp",
    alt: "Air Jordan 1 Low Mocha heel and box detail",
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
        alt: img.altText ?? `${productName} view ${idx + 1}`,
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
    <div className="flex flex-col gap-4 lg:col-span-7">
      {/* Primary 1:1 Studio Image Frame */}
      <div className="relative aspect-square w-full overflow-hidden rounded-[8px] border border-border bg-surface">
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
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom sneaker photo"
              className="absolute right-4 bottom-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <ZoomIn className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            </button>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-surface px-6 text-center text-muted-foreground">
            <ImageOff className="h-9 w-9 stroke-[1.5] opacity-70" aria-hidden="true" />
            <span className="text-sm font-medium">Foto belum tersedia</span>
          </div>
        )}
      </div>

      {/* Multi-Angle Thumbnail Strip */}
      {photos.length > 1 && (
        <div className="grid grid-cols-5 gap-3 sm:gap-4">
          {photos.slice(0, 5).map((photo, index) => {
            const isSelected = index === activeIndex;
            const thumbFailed = Boolean(failedIds[photo.id]);
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`View image ${index + 1}: ${photo.alt}`}
                aria-pressed={isSelected}
                className={cn(
                  "relative aspect-square overflow-hidden rounded-[8px] bg-surface transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  isSelected
                    ? "border-2 border-primary"
                    : "border border-border hover:border-primary"
                )}
              >
                {thumbFailed ? (
                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                    <ImageOff className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                  </div>
                ) : (
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(max-width: 1024px) 20vw, 12vw"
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
      )}

      {/* Lightbox Zoom Modal */}
      {zoomOpen && activePhoto && !activeFailed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Zoomed view of ${activePhoto.alt}`}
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
              aria-label="Close zoom preview"
              className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground hover:border-primary hover:text-primary"
            >
              <X className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
