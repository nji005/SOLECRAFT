"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Cloud,
  Loader2,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { ProductImageInput } from "@/shared/schemas/admin-product.schema";
import { cn } from "@/frontend/lib/utils";
import { SneakerImage } from "@/frontend/components/storefront/SneakerImage";

interface CloudinaryUploaderProps {
  images: ProductImageInput[];
  onChange: (nextImages: ProductImageInput[]) => void;
  onTrackRemovedPublicId?: (publicId: string) => void;
  folder?: "solecraft/products" | "solecraft/banners" | "solecraft/brands";
  sku?: string;
}

export function CloudinaryUploader({
  images,
  onChange,
  onTrackRemovedPublicId,
  folder = "solecraft/products",
  sku,
}: CloudinaryUploaderProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [uploadingCount, setUploadingCount] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);

  async function uploadFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const files = Array.from(fileList).filter((f) =>
      ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(f.type)
    );

    if (files.length === 0) {
      setError("Please choose valid JPG, PNG, or WEBP image files.");
      return;
    }

    setUploadingCount(files.length);
    const newlyUploaded: ProductImageInput[] = [];

    try {
      for (const file of files) {
        // 1. Request short-lived upload signature from protected Admin API
        const sigRes = await fetch("/api/upload/signature", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ folder }),
        });

        const sigData = await sigRes.json();
        if (!sigRes.ok) {
          throw new Error(
            sigData.error ?? "Failed to obtain Cloudinary upload signature."
          );
        }

        // 2. Direct signed upload from browser to Cloudinary
        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", sigData.apiKey);
        formData.append("timestamp", String(sigData.timestamp));
        formData.append("signature", sigData.signature);
        formData.append("folder", sigData.folder);

        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`,
          {
            method: "POST",
            body: formData,
          }
        );

        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok || !uploadJson.secure_url || !uploadJson.public_id) {
          throw new Error(
            uploadJson.error?.message ?? "Cloudinary upload failed."
          );
        }

        newlyUploaded.push({
          url: uploadJson.secure_url,
          publicId: uploadJson.public_id,
          altText: file.name.replace(/\.[^/.]+$/, ""),
          sortOrder: images.length + newlyUploaded.length,
          isPrimary: images.length === 0 && newlyUploaded.length === 0,
        });
      }

      if (newlyUploaded.length > 0) {
        const merged = [...images, ...newlyUploaded].map((img, idx) => ({
          ...img,
          sortOrder: idx,
        }));
        onChange(merged);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload images."
      );
    } finally {
      setUploadingCount(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleSetPrimary(index: number) {
    const updated = images.map((img, idx) => ({
      ...img,
      isPrimary: idx === index,
    }));
    onChange(updated);
  }

  function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy.map((img, idx) => ({ ...img, sortOrder: idx })));
  }

  async function handleRemove(index: number) {
    const removed = images[index];
    if (!removed) return;

    // If unsaved freshly uploaded image, delete from Cloudinary immediately;
    // otherwise track for deletion on form save.
    if (!removed.id) {
      fetch("/api/upload/signature", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicId: removed.publicId }),
      }).catch(() => {});
    } else if (onTrackRemovedPublicId) {
      onTrackRemovedPublicId(removed.publicId);
    }

    const remaining = images.filter((_, idx) => idx !== index);
    if (remaining.length > 0 && !remaining.some((i) => i.isPrimary)) {
      remaining[0] = { ...remaining[0], isPrimary: true };
    }
    onChange(remaining.map((img, idx) => ({ ...img, sortOrder: idx })));
  }

  return (
    <section
      aria-labelledby="card-media-heading"
      className="rounded-[8px] border border-border bg-background p-6"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <h2
          id="card-media-heading"
          className="font-display text-base font-semibold text-foreground"
        >
          Product Photos
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
          <Cloud className="h-3.5 w-3.5 stroke-[1.5] text-primary" aria-hidden="true" />
          <span>Cloudinary Direct Signed Upload</span>
        </span>
      </div>

      {/* Dashed Dropzone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          uploadFiles(e.dataTransfer.files);
        }}
        className={cn(
          "mb-6 cursor-pointer rounded-[6px] border border-dashed p-6 text-center transition-colors duration-150",
          isDragging
            ? "border-primary bg-surface"
            : "border-primary/40 bg-background-alt hover:border-primary hover:bg-surface"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={(e) => uploadFiles(e.target.files)}
          className="hidden"
        />

        <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background">
          {uploadingCount > 0 ? (
            <Loader2
              className="h-5 w-5 animate-spin text-primary"
              aria-hidden="true"
            />
          ) : (
            <UploadCloud
              className="h-5 w-5 stroke-[1.5] text-primary"
              aria-hidden="true"
            />
          )}
        </div>

        <p className="text-sm font-medium text-foreground">
          {uploadingCount > 0 ? (
            `Uploading ${uploadingCount} photo${uploadingCount > 1 ? "s" : ""} to Cloudinary...`
          ) : (
            <>
              Drop sneaker angles here or{" "}
              <span className="text-primary underline underline-offset-4">
                browse files
              </span>
            </>
          )}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          JPG, PNG, WEBP · auto-optimized via Cloudinary
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-[4px] border border-badge-deal-border bg-badge-deal-bg px-3.5 py-2.5 text-xs font-medium text-destructive"
        >
          {error}
        </p>
      )}

      {/* Uploaded Image Grid (4 Columns matching Stitch) */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {images.map((img, idx) => (
            <div
              key={`${img.publicId}-${idx}`}
              className={cn(
                "group relative aspect-square overflow-hidden rounded-[6px] bg-surface",
                img.isPrimary
                  ? "border-2 border-primary"
                  : "border border-border"
              )}
            >
              <SneakerImage
                src={img.url}
                alt={img.altText ?? `Product photo ${idx + 1}`}
                sku={sku}
                sizes="180px"
              />

              {/* Top-left Primary pill or Set Primary action */}
              {img.isPrimary ? (
                <span className="absolute top-2 left-2 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-semibold leading-none text-primary-foreground">
                  Primary
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSetPrimary(idx)}
                  title="Set as Primary photo"
                  className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full border border-border bg-background/95 px-2 py-0.5 text-[10px] font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:border-primary"
                >
                  <Star className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Primary</span>
                </button>
              )}

              {/* Top-right Delete button */}
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Delete photo ${idx + 1}`}
                className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-border bg-background/95 text-destructive transition-colors hover:border-destructive"
              >
                <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
              </button>

              {/* Bottom Reorder Controls */}
              {images.length > 1 && (
                <div className="absolute right-2 bottom-2 left-2 flex items-center justify-between opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label="Move photo left"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] border border-border bg-background/95 text-foreground disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label="Move photo right"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] border border-border bg-background/95 text-foreground disabled:opacity-40"
                  >
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
