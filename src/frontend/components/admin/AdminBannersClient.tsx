"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Cloud,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type { AdminBannerItem } from "@/shared/types/admin";
import {
  createBannerAction,
  deleteBannerAction,
  toggleBannerActiveAction,
  updateBannerAction,
} from "@/app/actions/admin-banner.actions";
import { SneakerImage } from "@/frontend/components/storefront/SneakerImage";
import { cn } from "@/frontend/lib/utils";

export interface BannerCtaLinkOption {
  label: string;
  value: string;
}

export interface BannerCtaLinkGroup {
  group: string;
  options: BannerCtaLinkOption[];
}

interface AdminBannersClientProps {
  initialBanners: AdminBannerItem[];
  ctaLinkGroups: BannerCtaLinkGroup[];
}

const CUSTOM_CTA_VALUE = "__custom__";

export function AdminBannersClient({
  initialBanners,
  ctaLinkGroups,
}: AdminBannersClientProps) {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const presetValues = React.useMemo(
    () =>
      new Set(
        ctaLinkGroups.flatMap((group) => group.options.map((opt) => opt.value))
      ),
    [ctaLinkGroups]
  );

  const [banners, setBanners] = React.useState(initialBanners);
  const [editingId, setEditingId] = React.useState<string | "NEW">("NEW");

  const [title, setTitle] = React.useState("");
  const [subtitle, setSubtitle] = React.useState("");
  const [badgeText, setBadgeText] = React.useState("");
  const [ctaLabel, setCtaLabel] = React.useState("BELANJA SEKARANG");
  const [ctaHref, setCtaHref] = React.useState("/products");
  const [useCustomCtaHref, setUseCustomCtaHref] = React.useState(false);
  const [imageUrl, setImageUrl] = React.useState("");
  const [publicId, setPublicId] = React.useState<string | null>(null);
  const [placement, setPlacement] = React.useState<
    "HERO" | "PROMO" | "COLLECTION"
  >("HERO");
  const [sortOrder, setSortOrder] = React.useState(0);
  const [isActive, setIsActive] = React.useState(true);

  const [uploading, setUploading] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    setBanners(initialBanners);
  }, [initialBanners]);

  function resetToNew() {
    setEditingId("NEW");
    setTitle("");
    setSubtitle("");
    setBadgeText("");
    setCtaLabel("BELANJA SEKARANG");
    setCtaHref("/products");
    setUseCustomCtaHref(false);
    setImageUrl("");
    setPublicId(null);
    setPlacement("HERO");
    setSortOrder(banners.length);
    setIsActive(true);
    setError(null);
    setSuccessMsg(null);
  }

  function loadBanner(b: AdminBannerItem) {
    setEditingId(b.id);
    setTitle(b.title);
    setSubtitle(b.subtitle ?? "");
    setBadgeText(b.badgeText ?? "");
    setCtaLabel(b.ctaLabel ?? "");
    const loadedHref = b.ctaHref ?? "/products";
    setCtaHref(loadedHref);
    setUseCustomCtaHref(
      Boolean(loadedHref) && !presetValues.has(loadedHref)
    );
    setImageUrl(b.imageUrl);
    setPublicId(b.publicId);
    setPlacement(
      b.placement === "PROMO" || b.placement === "COLLECTION"
        ? b.placement
        : "HERO"
    );
    setSortOrder(b.sortOrder);
    setIsActive(b.isActive);
    setError(null);
    setSuccessMsg(null);
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);

    try {
      const sigRes = await fetch("/api/upload/signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "solecraft/banners" }),
      });

      const sigData = await sigRes.json();
      if (!sigRes.ok) {
        throw new Error(
          sigData.error ?? "Failed to request Cloudinary upload signature."
        );
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", sigData.apiKey);
      formData.append("timestamp", String(sigData.timestamp));
      formData.append("signature", sigData.signature);
      formData.append("folder", sigData.folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`,
        { method: "POST", body: formData }
      );
      const uploadJson = await uploadRes.json();

      if (!uploadRes.ok || !uploadJson.secure_url) {
        throw new Error(
          uploadJson.error?.message ?? "Cloudinary banner upload failed."
        );
      }

      setImageUrl(uploadJson.secure_url);
      setPublicId(uploadJson.public_id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const payload = {
      title,
      subtitle: subtitle || null,
      badgeText: badgeText || null,
      ctaLabel: ctaLabel || null,
      ctaHref: ctaHref || null,
      imageUrl,
      publicId,
      placement,
      sortOrder: Number(sortOrder) || 0,
      isActive,
    };

    startTransition(async () => {
      if (editingId === "NEW") {
        const res = await createBannerAction(payload);
        if (!res.ok) {
          setError(res.error ?? "Failed to create banner.");
          return;
        }
        setSuccessMsg(`Created banner "${title}".`);
        resetToNew();
        router.refresh();
      } else {
        const res = await updateBannerAction(editingId, payload);
        if (!res.ok) {
          setError(res.error ?? "Failed to update banner.");
          return;
        }
        setSuccessMsg(`Updated banner "${title}".`);
        router.refresh();
      }
    });
  }

  function handleToggleActive(b: AdminBannerItem) {
    const next = !b.isActive;
    setBanners((prev) =>
      prev.map((item) => (item.id === b.id ? { ...item, isActive: next } : item))
    );
    startTransition(async () => {
      const res = await toggleBannerActiveAction(b.id, next);
      if (!res.ok) {
        setBanners((prev) =>
          prev.map((item) =>
            item.id === b.id ? { ...item, isActive: b.isActive } : item
          )
        );
      } else {
        router.refresh();
      }
    });
  }

  function handleDelete(b: AdminBannerItem) {
    if (!window.confirm(`Delete banner "${b.title}"?`)) return;
    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await deleteBannerAction(b.id);
      if (!res.ok) {
        setError(res.error ?? "Failed to delete banner.");
        return;
      }
      if (editingId === b.id) resetToNew();
      setSuccessMsg(`Deleted banner "${b.title}".`);
      router.refresh();
    });
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Homepage Banners
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage Hero slides and promotional campaign banners backed by
            Cloudinary direct signed uploads.
          </p>
        </div>

        <button
          type="button"
          onClick={resetToNew}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[4px] bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4 stroke-[2]" />
          <span>Add Banner</span>
        </button>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left Banner List (7 cols) */}
        <section className="rounded-[8px] border border-border bg-background p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-display text-base font-semibold text-foreground">
              Configured Banners
            </h2>
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {banners.length} banners
            </span>
          </div>

          {banners.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No banners configured yet. Create your first hero banner on the
              right.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {banners.map((b) => (
                <article
                  key={b.id}
                  className={cn(
                    "flex flex-col gap-4 rounded-[8px] border p-4 transition-colors sm:flex-row sm:items-center",
                    editingId === b.id
                      ? "border-primary bg-background-alt"
                      : "border-border bg-background"
                  )}
                >
                  <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-[6px] border border-border bg-surface sm:w-36">
                    <SneakerImage
                      src={b.imageUrl}
                      alt={b.title}
                      sizes="160px"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-primary/30 bg-surface px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-primary uppercase">
                        {b.placement}
                      </span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        Order #{b.sortOrder}
                      </span>
                      {b.badgeText && (
                        <span className="truncate text-[11px] text-muted-foreground">
                          · {b.badgeText}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 truncate text-sm font-semibold text-foreground">
                      {b.title}
                    </h3>
                    {b.subtitle && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {b.subtitle}
                      </p>
                    )}
                    {b.ctaLabel && (
                      <p className="mt-1 text-[11px] font-medium text-primary">
                        CTA: {b.ctaLabel} → {b.ctaHref ?? "/products"}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:items-end">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={b.isActive}
                      onClick={() => handleToggleActive(b)}
                      className={cn(
                        "relative inline-flex h-5 w-9 rounded-full p-0.5 transition-colors",
                        b.isActive ? "bg-primary" : "bg-secondary"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-4 w-4 rounded-full bg-background transition-transform",
                          b.isActive ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => loadBanner(b)}
                        aria-label={`Edit ${b.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground"
                      >
                        <Pencil className="h-3.5 w-3.5 stroke-[1.5]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(b)}
                        disabled={isPending}
                        aria-label={`Delete ${b.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-background text-muted-foreground hover:border-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Right Create/Edit Form with Cloudinary Upload (5 cols) */}
        <section className="rounded-[8px] border border-border bg-background p-6 xl:col-span-5">
          <div className="mb-5 flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 stroke-[1.5] text-primary" />
              <h2 className="font-display text-base font-semibold text-foreground">
                {editingId === "NEW" ? "Create Banner" : "Edit Banner"}
              </h2>
            </div>
            {editingId !== "NEW" && (
              <button
                type="button"
                onClick={resetToNew}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[6px] border border-badge-deal-border bg-badge-deal-bg px-3.5 py-2.5 text-xs font-medium text-destructive"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg px-3.5 py-2.5 text-xs font-medium text-badge-ready-fg">
              <Check className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="flex flex-col gap-4">
            {/* Cloudinary Banner Uploader */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">
                  Banner Image
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Cloud className="h-3 w-3 text-primary" />
                  <span>Cloudinary Signed Upload</span>
                </span>
              </div>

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
                className="cursor-pointer rounded-[6px] border border-dashed border-primary/40 bg-background-alt p-4 text-center transition-colors hover:border-primary hover:bg-surface"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => handleFileUpload(e.target.files?.[0])}
                  className="hidden"
                />
                {uploading ? (
                  <div className="flex items-center justify-center gap-2 py-2 text-xs font-medium text-primary">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Uploading banner to Cloudinary...</span>
                  </div>
                ) : imageUrl ? (
                  <div className="space-y-2">
                    <div className="relative h-32 w-full overflow-hidden rounded-[6px] border border-border bg-surface">
                      <SneakerImage
                        src={imageUrl}
                        alt={title || "Banner preview"}
                        sizes="400px"
                      />
                    </div>
                    <p className="text-xs font-medium text-primary underline underline-offset-4">
                      Click to replace via Cloudinary
                    </p>
                  </div>
                ) : (
                  <div className="py-2">
                    <UploadCloud className="mx-auto mb-1.5 h-6 w-6 stroke-[1.5] text-primary" />
                    <p className="text-xs font-medium text-foreground">
                      Upload banner photo (16:9 recommended)
                    </p>
                  </div>
                )}
              </div>

              <input
                type="text"
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Or paste /images/stitch/... or Cloudinary URL"
                aria-label="Banner image URL"
                className="mt-2 h-9 w-full rounded-[4px] border border-border bg-background px-3 text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="banner-title"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Headline / Title
              </label>
              <input
                id="banner-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Footwear for a Calmer, Sharper Step"
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label
                htmlFor="banner-subtitle"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Subtitle
              </label>
              <textarea
                id="banner-subtitle"
                rows={2}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Thoughtfully curated multi-brand sneakers verified for authenticity..."
                className="w-full rounded-[4px] border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="banner-badge"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Eyebrow / Badge
                </label>
                <input
                  id="banner-badge"
                  type="text"
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  placeholder="CURATED ROTATION"
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="banner-placement"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Placement
                </label>
                <select
                  id="banner-placement"
                  value={placement}
                  onChange={(e) =>
                    setPlacement(
                      e.target.value as "HERO" | "PROMO" | "COLLECTION"
                    )
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="HERO">HERO (Homepage Main)</option>
                  <option value="PROMO">PROMO (Campaign Strip)</option>
                  <option value="COLLECTION">COLLECTION (Editorial)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="banner-cta-label"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  CTA Label
                </label>
                <input
                  id="banner-cta-label"
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  placeholder="SHOP NOW"
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="banner-cta-href"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  CTA Link
                </label>
                <select
                  id="banner-cta-href"
                  value={useCustomCtaHref ? CUSTOM_CTA_VALUE : ctaHref}
                  onChange={(e) => {
                    const next = e.target.value;
                    if (next === CUSTOM_CTA_VALUE) {
                      setUseCustomCtaHref(true);
                    } else {
                      setUseCustomCtaHref(false);
                      setCtaHref(next);
                    }
                  }}
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  {ctaLinkGroups.map((group) => (
                    <optgroup key={group.group} label={group.group}>
                      {group.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  <optgroup label="Lainnya">
                    <option value={CUSTOM_CTA_VALUE}>
                      Link Kustom (Ketik Manual)...
                    </option>
                  </optgroup>
                </select>
                {useCustomCtaHref && (
                  <input
                    type="text"
                    value={ctaHref}
                    onChange={(e) => setCtaHref(e.target.value)}
                    placeholder="/products?brand=nike"
                    aria-label="Custom CTA Link"
                    className="mt-2 h-9 w-full rounded-[4px] border border-border bg-background px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label
                  htmlFor="banner-sort"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Sort Order
                </label>
                <input
                  id="banner-sort"
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) =>
                    setSortOrder(Number.parseInt(e.target.value || "0", 10))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-[6px] border border-border bg-background-alt px-3.5 py-2.5">
              <span className="text-xs font-medium text-foreground">
                Active on Storefront
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((v) => !v)}
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors",
                  isActive ? "bg-primary" : "bg-secondary"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-5 w-5 rounded-full bg-background transition-transform",
                    isActive ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <button
                type="submit"
                disabled={isPending || uploading}
                className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {editingId === "NEW" ? "Create Banner" : "Save Banner"}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
