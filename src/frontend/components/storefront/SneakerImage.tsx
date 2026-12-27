"use client";

import * as React from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/frontend/lib/utils";

interface SneakerImageProps {
  src?: string | null;
  alt: string;
  brandName?: string;
  sku?: string;
  colorway?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export function SneakerImage({
  src,
  alt,
  className,
  sizes = "(max-width: 768px) 50vw, 25vw",
  priority = false,
}: SneakerImageProps) {
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    setHasError(false);
  }, [src]);

  const cleanSrc = src?.trim() ?? "";
  const isMissing =
    cleanSrc.length === 0 ||
    cleanSrc.includes("res.cloudinary.com/demo/image/upload/v1/solecraft/");

  if (isMissing || hasError) {
    return (
      <div
        role="img"
        aria-label={`${alt} — Foto belum tersedia`}
        className={cn(
          "flex h-full w-full flex-col items-center justify-center gap-2 bg-surface px-3 text-center text-muted-foreground",
          className
        )}
      >
        <ImageOff className="h-6 w-6 stroke-[1.5] opacity-70" aria-hidden="true" />
        <span className="text-[11px] font-medium leading-tight">
          Foto belum tersedia
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden bg-surface",
        className
      )}
    >
      <Image
        src={cleanSrc}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        onError={() => {
          if (!hasError) setHasError(true);
        }}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
