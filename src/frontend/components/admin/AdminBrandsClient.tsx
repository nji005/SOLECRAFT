"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Loader2,
  Pencil,
  Plus,
  Ruler,
  Trash2,
  X,
} from "lucide-react";
import type { AdminBrandItem } from "@/shared/types/admin";
import type { SizeGuideRow } from "@/shared/types/size-guide";
import {
  createBrandAction,
  deleteBrandAction,
  updateBrandAction,
} from "@/app/actions/admin-brand.actions";
import { slugify } from "@/shared/utils/slugify";
import { cn } from "@/frontend/lib/utils";

interface AdminBrandsClientProps {
  initialBrands: AdminBrandItem[];
}

const DEFAULT_SIZE_ROWS: SizeGuideRow[] = [
  { us: "6.5", uk: "6", eu: "39", cm: "24.5" },
  { us: "7", uk: "6", eu: "40", cm: "25" },
  { us: "8", uk: "7", eu: "41", cm: "26" },
  { us: "8.5", uk: "7.5", eu: "42", cm: "26.5" },
  { us: "9.5", uk: "8.5", eu: "43", cm: "27.5" },
  { us: "10", uk: "9", eu: "44", cm: "28" },
  { us: "11", uk: "10", eu: "45", cm: "29" },
];

export function AdminBrandsClient({ initialBrands }: AdminBrandsClientProps) {
  const router = useRouter();
  const [brands, setBrands] = React.useState(initialBrands);
  const [editingId, setEditingId] = React.useState<string | "NEW" | null>(
    initialBrands[0]?.id ?? null
  );

  // Form state
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [logoUrl, setLogoUrl] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [unitNote, setUnitNote] = React.useState("");
  const [fitNotes, setFitNotes] = React.useState("");
  const [rows, setRows] = React.useState<SizeGuideRow[]>(DEFAULT_SIZE_ROWS);

  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    setBrands(initialBrands);
  }, [initialBrands]);

  const loadBrandIntoForm = React.useCallback((brand: AdminBrandItem) => {
    setEditingId(brand.id);
    setName(brand.name);
    setSlug(brand.slug);
    setSlugTouched(true);
    setLogoUrl(brand.logoUrl ?? "");
    setDescription(brand.description ?? "");
    setUnitNote(brand.sizeGuide.unitNote ?? "");
    setFitNotes(brand.sizeGuide.fitNotes ?? "");
    setRows(
      brand.sizeGuide.rows.length > 0
        ? brand.sizeGuide.rows.map((r) => ({ ...r }))
        : DEFAULT_SIZE_ROWS.map((r) => ({ ...r }))
    );
    setError(null);
    setSuccessMsg(null);
  }, []);

  React.useEffect(() => {
    if (initialBrands.length > 0 && editingId && editingId !== "NEW") {
      const found = initialBrands.find((b) => b.id === editingId);
      if (found) loadBrandIntoForm(found);
    }
    // Only initialize on mount or when editingId changes explicitly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startNewBrand() {
    setEditingId("NEW");
    setName("");
    setSlug("");
    setSlugTouched(false);
    setLogoUrl("");
    setDescription("");
    setUnitNote("Official US/UK/EU/CM conversion based on manufacturer chart.");
    setFitNotes("True to size for standard feet. Wide feet go +0.5 US.");
    setRows(DEFAULT_SIZE_ROWS.map((r) => ({ ...r })));
    setError(null);
    setSuccessMsg(null);
  }

  function updateRow(idx: number, field: keyof SizeGuideRow, value: string) {
    setRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  }

  function addRow() {
    const last = rows[rows.length - 1];
    const nextEu = last ? String((parseFloat(last.eu) || 40) + 1) : "40";
    setRows((prev) => [
      ...prev,
      {
        us: last ? String((parseFloat(last.us) || 7) + 0.5) : "7",
        uk: last ? String((parseFloat(last.uk) || 6) + 0.5) : "6",
        eu: nextEu,
        cm: last ? String((parseFloat(last.cm) || 25) + 0.5) : "25",
      },
    ]);
  }

  function removeRow(idx: number) {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const payload = {
      name,
      slug,
      logoUrl: logoUrl || null,
      description: description || null,
      unitNote,
      fitNotes,
      rows,
    };

    startTransition(async () => {
      if (editingId === "NEW" || !editingId) {
        const res = await createBrandAction(payload);
        if (!res.ok) {
          setError(res.error ?? "Failed to create brand.");
          return;
        }
        setSuccessMsg(`Brand "${name}" created with size guide.`);
        if (res.brandId) setEditingId(res.brandId);
        router.refresh();
      } else {
        const res = await updateBrandAction(editingId, payload);
        if (!res.ok) {
          setError(res.error ?? "Failed to update brand.");
          return;
        }
        setSuccessMsg(`Saved "${name}" and updated its dynamic Size Guide.`);
        router.refresh();
      }
    });
  }

  function handleDelete(brand: AdminBrandItem) {
    if (
      !window.confirm(
        `Delete brand "${brand.name}"? This only succeeds if no sneakers use this brand.`
      )
    ) {
      return;
    }

    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await deleteBrandAction(brand.id);
      if (!res.ok) {
        setError(res.error ?? "Unable to delete brand.");
        return;
      }
      const remaining = brands.filter((b) => b.id !== brand.id);
      setBrands(remaining);
      if (editingId === brand.id) {
        if (remaining[0]) loadBrandIntoForm(remaining[0]);
        else startNewBrand();
      }
      setSuccessMsg(`Deleted brand "${brand.name}".`);
      router.refresh();
    });
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8">
      {/* Page Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Brands &amp; Size Guides
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage sneaker brands and dynamic per-brand US / UK / EU / CM size
            conversion charts shown on every Product Detail Page.
          </p>
        </div>

        <button
          type="button"
          onClick={startNewBrand}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[4px] bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="h-4 w-4 stroke-[2]" aria-hidden="true" />
          <span>Add Brand</span>
        </button>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left List (5 cols) */}
        <section className="rounded-[8px] border border-border bg-background p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-display text-base font-semibold text-foreground">
              Registered Brands
            </h2>
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {brands.length} total
            </span>
          </div>

          <div className="flex flex-col divide-y divide-border">
            {brands.map((brand) => {
              const selected = editingId === brand.id;
              return (
                <div
                  key={brand.id}
                  className={cn(
                    "flex items-center justify-between gap-3 py-3.5 transition-colors",
                    selected && "-mx-3 rounded-[6px] bg-background-alt px-3"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => loadBrandIntoForm(brand)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {brand.name}
                      </span>
                      <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                        {brand.sizeGuide.rows.length} sizes
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      /{brand.slug} · {brand.productCount} sneaker
                      {brand.productCount === 1 ? "" : "s"}
                    </p>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => loadBrandIntoForm(brand)}
                      aria-label={`Edit ${brand.name}`}
                      className={cn(
                        "inline-flex h-8 w-8 items-center justify-center rounded-[4px] border transition-colors",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground"
                      )}
                    >
                      <Pencil className="h-3.5 w-3.5 stroke-[1.5]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(brand)}
                      disabled={isPending}
                      aria-label={`Delete ${brand.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-background text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Editor (7 cols) */}
        <section className="rounded-[8px] border border-border bg-background p-6 xl:col-span-7">
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <Ruler className="h-4 w-4 stroke-[1.5] text-primary" />
              <h2 className="font-display text-base font-semibold text-foreground">
                {editingId === "NEW"
                  ? "Create New Brand & Size Guide"
                  : `Edit Brand: ${name || "Select a brand"}`}
              </h2>
            </div>
            {editingId === "NEW" && brands[0] && (
              <button
                type="button"
                onClick={() => loadBrandIntoForm(brands[0])}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[6px] border border-badge-deal-border bg-badge-deal-bg px-4 py-2.5 text-xs font-medium text-destructive"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg px-4 py-2.5 text-xs font-medium text-badge-ready-fg">
              <Check className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="brand-name"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Brand Name
                </label>
                <input
                  id="brand-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slugTouched) setSlug(slugify(e.target.value));
                  }}
                  placeholder="e.g. New Balance"
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label
                  htmlFor="brand-slug"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  URL Slug
                </label>
                <input
                  id="brand-slug"
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(
                      e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
                    );
                  }}
                  placeholder="new-balance"
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="brand-logo"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Logo URL (Optional)
                </label>
                <input
                  id="brand-logo"
                  type="text"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="/images/stitch/... or https://res.cloudinary.com/..."
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label
                  htmlFor="brand-fit-notes"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Sizing &amp; Fit Advice
                </label>
                <input
                  id="brand-fit-notes"
                  type="text"
                  value={fitNotes}
                  onChange={(e) => setFitNotes(e.target.value)}
                  placeholder="True to size. Wide feet go +0.5 US."
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="brand-desc"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Brand Story / Description
              </label>
              <textarea
                id="brand-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short editorial brand overview..."
                className="w-full rounded-[4px] border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label
                htmlFor="brand-unit-note"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Size Guide Unit Note
              </label>
              <input
                id="brand-unit-note"
                type="text"
                value={unitNote}
                onChange={(e) => setUnitNote(e.target.value)}
                placeholder="Measured heel-to-toe in centimeters (CM / JP)."
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {/* Dynamic US / UK / EU / CM Table Editor */}
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Size Conversion Table (US / UK / EU / CM)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Stored in MySQL <code>Brand.sizeGuideJson</code> and shown
                    dynamically on PDP &amp; /size-guide.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addRow}
                  className="h-8 shrink-0 rounded-[4px] bg-secondary px-3 text-xs font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  + Add Size Row
                </button>
              </div>

              <div className="overflow-x-auto rounded-[6px] border border-border">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border bg-background-alt">
                      <th className="p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                        US
                      </th>
                      <th className="p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                        UK
                      </th>
                      <th className="p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                        EU
                      </th>
                      <th className="p-2 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                        CM
                      </th>
                      <th className="w-10 p-2 text-center text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                        Act
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((row, idx) => (
                      <tr key={idx}>
                        <td className="p-1.5">
                          <input
                            type="text"
                            required
                            value={row.us}
                            onChange={(e) =>
                              updateRow(idx, "us", e.target.value)
                            }
                            aria-label={`US row ${idx + 1}`}
                            className="h-9 w-full rounded-[4px] border border-border bg-background px-2.5 text-xs text-foreground tabular-nums focus:border-primary focus:outline-none"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            required
                            value={row.uk}
                            onChange={(e) =>
                              updateRow(idx, "uk", e.target.value)
                            }
                            aria-label={`UK row ${idx + 1}`}
                            className="h-9 w-full rounded-[4px] border border-border bg-background px-2.5 text-xs text-foreground tabular-nums focus:border-primary focus:outline-none"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            required
                            value={row.eu}
                            onChange={(e) =>
                              updateRow(idx, "eu", e.target.value)
                            }
                            aria-label={`EU row ${idx + 1}`}
                            className="h-9 w-full rounded-[4px] border border-border bg-background px-2.5 text-xs font-medium text-foreground tabular-nums focus:border-primary focus:outline-none"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            required
                            value={row.cm}
                            onChange={(e) =>
                              updateRow(idx, "cm", e.target.value)
                            }
                            aria-label={`CM row ${idx + 1}`}
                            className="h-9 w-full rounded-[4px] border border-border bg-background px-2.5 text-xs text-foreground tabular-nums focus:border-primary focus:outline-none"
                          />
                        </td>
                        <td className="p-1.5 text-center">
                          <button
                            type="button"
                            disabled={rows.length <= 1}
                            onClick={() => removeRow(idx)}
                            aria-label={`Remove size row ${idx + 1}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted-foreground hover:bg-background-alt hover:text-destructive disabled:opacity-30"
                          >
                            <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {editingId === "NEW"
                    ? "Create Brand & Size Guide"
                    : "Save Brand & Size Guide"}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
