"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import type {
  AdminFormBrandOption,
  AdminFormCategoryOption,
  AdminProductEditData,
} from "@/shared/types/admin";
import type {
  ProductImageInput,
  ProductVariantInput,
} from "@/shared/schemas/admin-product.schema";
import {
  createAdminProductAction,
  updateAdminProductAction,
} from "@/app/actions/admin-product.actions";
import { CloudinaryUploader } from "@/frontend/components/admin/CloudinaryUploader";
import { VariantMatrix } from "@/frontend/components/admin/VariantMatrix";
import { formatIDR } from "@/shared/utils/format-currency";
import { slugify } from "@/shared/utils/slugify";
import { cn } from "@/frontend/lib/utils";

interface AdminProductFormProps {
  mode: "create" | "edit";
  brands: AdminFormBrandOption[];
  categories: AdminFormCategoryOption[];
  initialProduct?: AdminProductEditData;
}

const DEFAULT_VARIANTS: ProductVariantInput[] = [
  {
    sizeEu: "40",
    sizeUs: "7",
    sizeUk: "6",
    sizeCm: "25",
    price: 2399000,
    compareAtPrice: 2750000,
    stock: 4,
    availabilityType: "READY_STOCK",
    poEtaDays: null,
  },
  {
    sizeEu: "41",
    sizeUs: "8",
    sizeUk: "7",
    sizeCm: "26",
    price: 2450000,
    compareAtPrice: 2800000,
    stock: 2,
    availabilityType: "READY_STOCK",
    poEtaDays: null,
  },
  {
    sizeEu: "42",
    sizeUs: "8.5",
    sizeUk: "7.5",
    sizeCm: "26.5",
    price: 2499000,
    compareAtPrice: 2850000,
    stock: 3,
    availabilityType: "READY_STOCK",
    poEtaDays: null,
  },
  {
    sizeEu: "43",
    sizeUs: "9.5",
    sizeUk: "8.5",
    sizeCm: "27.5",
    price: 2699000,
    compareAtPrice: null,
    stock: 10,
    availabilityType: "PRE_ORDER",
    poEtaDays: 10,
  },
  {
    sizeEu: "44",
    sizeUs: "10",
    sizeUk: "9",
    sizeCm: "28",
    price: 2799000,
    compareAtPrice: null,
    stock: 10,
    availabilityType: "PRE_ORDER",
    poEtaDays: 14,
  },
];

const GENDER_OPTIONS: Array<{
  value: "MEN" | "WOMEN" | "UNISEX" | "KIDS";
  label: string;
}> = [
  { value: "MEN", label: "Men" },
  { value: "WOMEN", label: "Women" },
  { value: "UNISEX", label: "Unisex" },
  { value: "KIDS", label: "Kids" },
];

export function AdminProductForm({
  mode,
  brands,
  categories,
  initialProduct,
}: AdminProductFormProps) {
  const router = useRouter();
  const [name, setName] = React.useState(initialProduct?.name ?? "");
  const [sku, setSku] = React.useState(initialProduct?.sku ?? "");
  const [slug, setSlug] = React.useState(initialProduct?.slug ?? "");
  const [slugTouched, setSlugTouched] = React.useState(mode === "edit");
  const [colorway, setColorway] = React.useState(
    initialProduct?.colorway ?? ""
  );
  const [description, setDescription] = React.useState(
    initialProduct?.description ?? ""
  );
  const [brandId, setBrandId] = React.useState(
    initialProduct?.brandId ?? brands[0]?.id ?? ""
  );
  const [categoryId, setCategoryId] = React.useState(
    initialProduct?.categoryId ?? categories[0]?.id ?? ""
  );
  const [gender, setGender] = React.useState<
    "MEN" | "WOMEN" | "UNISEX" | "KIDS"
  >(initialProduct?.gender ?? "UNISEX");
  const [isActive, setIsActive] = React.useState(
    initialProduct?.isActive ?? true
  );
  const [isFeatured, setIsFeatured] = React.useState(
    initialProduct?.isFeatured ?? false
  );
  const [isBestSeller, setIsBestSeller] = React.useState(
    initialProduct?.isBestSeller ?? false
  );
  const [images, setImages] = React.useState<ProductImageInput[]>(
    initialProduct?.images ?? []
  );
  const [variants, setVariants] = React.useState<ProductVariantInput[]>(
    initialProduct?.variants && initialProduct.variants.length > 0
      ? initialProduct.variants
      : DEFAULT_VARIANTS
  );
  const [removedPublicIds, setRemovedPublicIds] = React.useState<string[]>([]);

  const [isPending, startTransition] = React.useTransition();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [savedNotice, setSavedNotice] = React.useState(false);

  const selectedBrand = React.useMemo(
    () => brands.find((b) => b.id === brandId),
    [brands, brandId]
  );

  const variantSummary = React.useMemo(() => {
    const validPrices = variants
      .map((v) => v.price)
      .filter((p) => Number.isFinite(p) && p > 0);
    const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : 0;
    const readyCount = variants.filter(
      (v) => v.availabilityType === "READY_STOCK"
    ).length;
    const poCount = variants.filter(
      (v) => v.availabilityType === "PRE_ORDER"
    ).length;
    return {
      minPrice,
      total: variants.length,
      readyCount,
      poCount,
    };
  }, [variants]);

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
  }

  function handleTrackRemovedPublicId(publicId: string) {
    setRemovedPublicIds((prev) =>
      prev.includes(publicId) ? prev : [...prev, publicId]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSavedNotice(false);

    const payload = {
      name,
      sku,
      slug,
      colorway,
      gender,
      description,
      brandId,
      categoryId,
      isActive,
      isFeatured,
      isBestSeller,
      images,
      variants,
    };

    startTransition(async () => {
      if (mode === "create") {
        const res = await createAdminProductAction(payload);
        if (!res.ok) {
          setErrorMessage(res.error ?? "Failed to create sneaker.");
          return;
        }
        setSavedNotice(true);
        router.push("/admin/products");
        router.refresh();
      } else if (initialProduct) {
        const res = await updateAdminProductAction(
          initialProduct.id,
          payload,
          removedPublicIds
        );
        if (!res.ok) {
          setErrorMessage(res.error ?? "Failed to update sneaker.");
          return;
        }
        setRemovedPublicIds([]);
        setSavedNotice(true);
        router.push("/admin/products");
        router.refresh();
      }
    });
  }

  const statusPillLabel = savedNotice
    ? "Published"
    : mode === "edit"
      ? isActive
        ? "Published"
        : "Hidden"
      : isActive
        ? "Draft"
        : "Draft (Hidden)";

  return (
    <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 flex-col">
      {/* Sticky Top Action Bar (Exact Stitch Design) */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-border bg-background-alt px-6 py-4 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 rounded-[4px] text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            <span>Back to Products</span>
          </Link>
          <span className="text-border" aria-hidden="true">
            |
          </span>
          <h1 className="font-display text-xl font-bold text-foreground sm:text-2xl">
            {mode === "create" ? "Add New Sneaker" : "Edit Sneaker"}
          </h1>
          <span
            className={cn(
              "rounded-full border border-border bg-surface px-3.5 py-1 text-xs font-medium",
              statusPillLabel === "Published"
                ? "text-badge-ready-fg"
                : "text-muted-foreground"
            )}
          >
            {statusPillLabel}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/products"
            className="inline-flex h-10 items-center justify-center rounded-[4px] border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Discard
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {isPending && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {isPending
                ? "Saving..."
                : mode === "create"
                  ? "Save & Publish Sneaker"
                  : "Save Changes"}
            </span>
          </button>
        </div>
      </header>

      {/* Error Banner */}
      {errorMessage && (
        <div className="px-6 pt-5 lg:px-8">
          <div
            role="alert"
            className="rounded-[6px] border border-badge-deal-border bg-badge-deal-bg px-4 py-3 text-sm font-medium text-destructive"
          >
            {errorMessage}
          </div>
        </div>
      )}

      {/* Main 2-Column Form Layout (68% Left / 32% Right matching Stitch) */}
      <div className="grid grid-cols-1 items-start gap-6 p-6 lg:p-8 xl:grid-cols-12">
        {/* Left Column (8 cols): 3 Stacked White Cards */}
        <div className="flex flex-col gap-5 xl:col-span-8">
          {/* Card 1: Sneaker Information */}
          <section
            aria-labelledby="card-info-heading"
            className="rounded-[8px] border border-border bg-background p-6"
          >
            <h2
              id="card-info-heading"
              className="mb-6 border-b border-border pb-4 font-display text-base font-semibold text-foreground"
            >
              Sneaker Information
            </h2>

            <div className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="product-name"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Product Name
                </label>
                <input
                  id="product-name"
                  type="text"
                  required
                  placeholder="e.g. Air Jordan 1 Low 'Mocha'"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="product-sku"
                    className="mb-1.5 block text-xs font-medium text-foreground"
                  >
                    Style Code / SKU
                  </label>
                  <input
                    id="product-sku"
                    type="text"
                    required
                    placeholder="e.g. DC0774-102"
                    value={sku}
                    onChange={(e) => setSku(e.target.value.toUpperCase())}
                    className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Indexed for live search
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="product-colorway"
                    className="mb-1.5 block text-xs font-medium text-foreground"
                  >
                    Colorway
                  </label>
                  <input
                    id="product-colorway"
                    type="text"
                    required
                    placeholder="e.g. Sail / Dark Mocha / Black"
                    value={colorway}
                    onChange={(e) => setColorway(e.target.value)}
                    className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="product-slug"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  URL Slug
                </label>
                <div className="flex h-10 items-center overflow-hidden rounded-[4px] border border-border bg-background-alt focus-within:border-primary focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1">
                  <span className="flex h-full items-center border-r border-border px-3.5 text-xs text-muted-foreground">
                    /products/
                  </span>
                  <input
                    id="product-slug"
                    type="text"
                    required
                    placeholder="air-jordan-1-low-mocha"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]/g, "")
                      );
                    }}
                    className="h-full flex-1 border-0 bg-background px-3.5 text-sm text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="product-description"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Description
                </label>
                <textarea
                  id="product-description"
                  rows={4}
                  required
                  placeholder="Describe leather craftsmanship, colorway details, and authenticity verification..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-[4px] border border-border bg-background px-3.5 py-2.5 text-sm leading-relaxed text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Product Photos (Cloudinary Direct Signed Upload) */}
          <CloudinaryUploader
            images={images}
            onChange={setImages}
            onTrackRemovedPublicId={handleTrackRemovedPublicId}
            sku={sku}
          />

          {/* Card 3: Per-Size Pricing & Availability Matrix */}
          <VariantMatrix variants={variants} onChange={setVariants} />
        </div>

        {/* Right Column (4 cols): 2 Stacked White Cards */}
        <div className="flex flex-col gap-5 xl:col-span-4">
          {/* Card 1: Classification */}
          <section
            aria-labelledby="card-class-heading"
            className="rounded-[8px] border border-border bg-background p-6"
          >
            <h2
              id="card-class-heading"
              className="mb-6 border-b border-border pb-4 font-display text-base font-semibold text-foreground"
            >
              Classification
            </h2>

            <div className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="brand-select"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Brand
                </label>
                <select
                  id="brand-select"
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                {selectedBrand && (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-badge-ready-fg">
                    <Check className="h-3.5 w-3.5 stroke-[2]" aria-hidden="true" />
                    <span>Linked to {selectedBrand.name} Size Guide</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="category-select"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Category / Silhouette
                </label>
                <select
                  id="category-select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.parentId ? `↳ ${c.name}` : c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-foreground">
                  Gender
                </span>
                <div
                  className="grid grid-cols-4 gap-1.5"
                  role="group"
                  aria-label="Select target gender"
                >
                  {GENDER_OPTIONS.map((opt) => {
                    const active = gender === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setGender(opt.value)}
                        className={cn(
                          "h-9 rounded-[4px] text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "bg-primary font-semibold text-primary-foreground"
                            : "border border-border bg-background font-medium text-muted-foreground hover:border-primary hover:text-foreground"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: Storefront Visibility & Merchandising */}
          <section
            aria-labelledby="card-visibility-heading"
            className="rounded-[8px] border border-border bg-background p-6"
          >
            <h2
              id="card-visibility-heading"
              className="mb-6 border-b border-border pb-4 font-display text-base font-semibold text-foreground"
            >
              Storefront Visibility &amp; Merchandising
            </h2>

            <div className="flex flex-col gap-4">
              {/* Toggle 1: Active on Storefront */}
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="toggle-active"
                  className="cursor-pointer text-sm text-foreground"
                >
                  Active on Storefront
                </label>
                <button
                  type="button"
                  id="toggle-active"
                  role="switch"
                  aria-checked={isActive}
                  onClick={() => setIsActive((v) => !v)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    isActive ? "bg-primary" : "bg-secondary"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-5 w-5 rounded-full bg-background transition-transform duration-150",
                      isActive ? "translate-x-5" : "translate-x-0"
                    )}
                  />
                </button>
              </div>

              {/* Toggle 2: Featured on Homepage */}
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="toggle-featured"
                  className="cursor-pointer text-sm text-foreground"
                >
                  Featured on Homepage
                </label>
                <button
                  type="button"
                  id="toggle-featured"
                  role="switch"
                  aria-checked={isFeatured}
                  onClick={() => setIsFeatured((v) => !v)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    isFeatured ? "bg-primary" : "bg-secondary"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-5 w-5 rounded-full bg-background transition-transform duration-150",
                      isFeatured ? "translate-x-5" : "translate-x-0"
                    )}
                  />
                </button>
              </div>

              {/* Toggle 3: Mark as Best Seller */}
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="toggle-bestseller"
                  className="cursor-pointer text-sm text-foreground"
                >
                  Mark as Best Seller
                </label>
                <button
                  type="button"
                  id="toggle-bestseller"
                  role="switch"
                  aria-checked={isBestSeller}
                  onClick={() => setIsBestSeller((v) => !v)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    isBestSeller ? "bg-primary" : "bg-secondary"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-5 w-5 rounded-full bg-background transition-transform duration-150",
                      isBestSeller ? "translate-x-5" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            </div>

            {/* Live Variant Summary Box (Exact Stitch Design) */}
            <div className="mt-6 rounded-[6px] border border-border bg-background-alt p-4">
              <p className="mb-1.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Live Variant Summary
              </p>
              <p className="text-xs leading-relaxed text-foreground tabular-nums">
                Starting Price:{" "}
                <strong className="font-semibold">
                  {variantSummary.minPrice > 0
                    ? formatIDR(variantSummary.minPrice)
                    : "Rp 0"}
                </strong>{" "}
                · {variantSummary.total}{" "}
                {variantSummary.total === 1 ? "Size" : "Sizes"} Configured ·{" "}
                {variantSummary.readyCount} Ready Stock /{" "}
                {variantSummary.poCount} Pre-Order
              </p>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
