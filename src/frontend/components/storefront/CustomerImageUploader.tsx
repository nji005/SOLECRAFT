"use client";

import * as React from "react";
import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { SneakerImage } from "./SneakerImage";
import { cn } from "@/frontend/lib/utils";

export interface UploadedCustomerPhoto {
  url: string;
  publicId: string;
}

interface CustomerImageUploaderProps {
  folder: "solecraft/returns" | "solecraft/reviews";
  orderId: string;
  value: UploadedCustomerPhoto | null;
  onChange: (next: UploadedCustomerPhoto | null) => void;
  label?: string;
  helperText?: string;
}

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function CustomerImageUploader({
  folder,
  orderId,
  value,
  onChange,
  label = "Unggah Foto (Opsional)",
  helperText = "Format JPG, PNG, atau WEBP maksimal 5 MB.",
}: CustomerImageUploaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [cloudinaryUnavailable, setCloudinaryUnavailable] =
    React.useState(false);
  const [manualUrl, setManualUrl] = React.useState("");

  async function processFile(file: File | undefined) {
    if (!file) return;
    setError(null);

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setError("Format file harus JPG, PNG, atau WEBP.");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError("Ukuran foto maksimal 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const sigRes = await fetch("/api/upload/customer-signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder, orderId }),
      });

      const sigData = (await sigRes.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        apiKey?: string;
        timestamp?: number;
        signature?: string;
        folder?: string;
        cloudName?: string;
        allowedFormats?: string;
      };

      if (sigRes.status === 503 || sigData.code === "CLOUDINARY_UNCONFIGURED") {
        setCloudinaryUnavailable(true);
        setError(
          "Unggah langsung ke Cloudinary belum aktif di server lokal. Anda dapat menempelkan tautan foto (https://) di bawah ini."
        );
        return;
      }

      if (
        !sigRes.ok ||
        !sigData.apiKey ||
        !sigData.timestamp ||
        !sigData.signature ||
        !sigData.cloudName ||
        !sigData.folder
      ) {
        throw new Error(
          sigData.error ?? "Gagal meminta izin unggah foto ke server."
        );
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", sigData.apiKey);
      formData.append("timestamp", String(sigData.timestamp));
      formData.append("signature", sigData.signature);
      formData.append("folder", sigData.folder);
      if (sigData.allowedFormats) {
        formData.append("allowed_formats", sigData.allowedFormats);
      }

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadJson = (await uploadRes.json().catch(() => ({}))) as {
        secure_url?: string;
        public_id?: string;
        error?: { message?: string };
      };

      if (!uploadRes.ok || !uploadJson.secure_url || !uploadJson.public_id) {
        throw new Error(
          uploadJson.error?.message ??
            "Gagal mengunggah foto ke Cloudinary. Coba lagi."
        );
      }

      onChange({
        url: uploadJson.secure_url,
        publicId: uploadJson.public_id,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat mengunggah."
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    void processFile(file);
  }

  function handleApplyManualUrl() {
    setError(null);
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      setError("Tautan foto harus diawali dengan https:// atau http://");
      return;
    }
    onChange({ url: trimmed, publicId: "" });
    setManualUrl("");
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="block text-xs font-medium text-foreground">
          {label}
        </span>
        <span className="text-[11px] text-muted-foreground">{helperText}</span>
      </div>

      {value ? (
        <div className="flex items-center gap-4 rounded-[6px] border border-border bg-background p-3">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[6px] border border-border bg-surface">
            <SneakerImage
              src={value.url}
              alt="Pratinjau foto terunggah"
              sizes="80px"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-foreground">
              Foto berhasil terunggah
            </p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {value.url}
            </p>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="mt-2 inline-flex items-center gap-1 rounded-[4px] border border-border bg-background-alt px-2.5 py-1 text-[11px] font-medium text-destructive transition-colors hover:border-destructive"
            >
              <Trash2 className="h-3 w-3 stroke-[1.5]" aria-hidden="true" />
              <span>Hapus Foto</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !uploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "cursor-pointer rounded-[6px] border border-dashed px-4 py-5 text-center transition-colors",
            dragging
              ? "border-primary bg-surface"
              : "border-border bg-background hover:border-primary hover:bg-surface/60"
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void processFile(e.target.files?.[0])}
            className="hidden"
          />

          {uploading ? (
            <div className="flex flex-col items-center gap-2 py-1 text-xs font-medium text-primary">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span>Mengunggah foto ke Cloudinary...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-primary">
                <UploadCloud className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
              </div>
              <p className="text-xs font-semibold text-foreground">
                Klik untuk pilih foto atau seret ke sini
              </p>
              <p className="text-[11px] text-muted-foreground">
                JPG, PNG, WEBP · Maks. 5 MB
              </p>
            </div>
          )}
        </div>
      )}

      {cloudinaryUnavailable && !value && (
        <div className="flex items-center gap-2 pt-1">
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="https://... (opsional saat Cloudinary lokal belum disetel)"
            className="h-9 flex-1 rounded-[4px] border border-border bg-background px-3 text-xs text-foreground focus:border-primary focus:outline-none"
          />
          <button
            type="button"
            onClick={handleApplyManualUrl}
            className="inline-flex h-9 items-center gap-1 rounded-[4px] border border-border bg-background-alt px-3 text-xs font-semibold text-foreground hover:border-primary"
          >
            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pakai URL</span>
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
