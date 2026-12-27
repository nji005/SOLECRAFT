"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CornerDownRight,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { AdminCategoryItem } from "@/shared/types/admin";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/app/actions/admin-category.actions";
import { slugify } from "@/shared/utils/slugify";
import { cn } from "@/frontend/lib/utils";

interface AdminCategoriesClientProps {
  initialCategories: AdminCategoryItem[];
}

export function AdminCategoriesClient({
  initialCategories,
}: AdminCategoriesClientProps) {
  const router = useRouter();
  const [categories, setCategories] = React.useState(initialCategories);
  const [editingId, setEditingId] = React.useState<string | "NEW">("NEW");

  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [parentId, setParentId] = React.useState<string>("");
  const [description, setDescription] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");

  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  // Organize categories hierarchically: parents first, followed by their children
  const orderedCategories = React.useMemo(() => {
    const parents = categories.filter((c) => !c.parentId);
    const childrenByParent = new Map<string, AdminCategoryItem[]>();
    const orphans: AdminCategoryItem[] = [];

    for (const c of categories) {
      if (c.parentId) {
        const list = childrenByParent.get(c.parentId) ?? [];
        list.push(c);
        childrenByParent.set(c.parentId, list);
      }
    }

    const result: AdminCategoryItem[] = [];
    const seen = new Set<string>();
    for (const p of parents) {
      result.push(p);
      seen.add(p.id);
      const kids = childrenByParent.get(p.id) ?? [];
      for (const k of kids) {
        result.push(k);
        seen.add(k.id);
      }
    }
    for (const c of categories) {
      if (!seen.has(c.id)) orphans.push(c);
    }
    return [...result, ...orphans];
  }, [categories]);

  const parentOptions = React.useMemo(
    () =>
      categories.filter((c) => !c.parentId && c.id !== editingId),
    [categories, editingId]
  );

  function resetToNew() {
    setEditingId("NEW");
    setName("");
    setSlug("");
    setSlugTouched(false);
    setParentId("");
    setDescription("");
    setImageUrl("");
    setError(null);
    setSuccessMsg(null);
  }

  function loadCategory(cat: AdminCategoryItem) {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setSlugTouched(true);
    setParentId(cat.parentId ?? "");
    setDescription(cat.description ?? "");
    setImageUrl(cat.imageUrl ?? "");
    setError(null);
    setSuccessMsg(null);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const payload = {
      name,
      slug,
      parentId: parentId || null,
      description: description || null,
      imageUrl: imageUrl || null,
    };

    startTransition(async () => {
      if (editingId === "NEW") {
        const res = await createCategoryAction(payload);
        if (!res.ok) {
          setError(res.error ?? "Failed to create category.");
          return;
        }
        setSuccessMsg(`Created "${name}" successfully.`);
        resetToNew();
        router.refresh();
      } else {
        const res = await updateCategoryAction(editingId, payload);
        if (!res.ok) {
          setError(res.error ?? "Failed to update category.");
          return;
        }
        setSuccessMsg(`Updated "${name}" successfully.`);
        router.refresh();
      }
    });
  }

  function handleDelete(cat: AdminCategoryItem) {
    if (
      !window.confirm(
        `Delete "${cat.name}"? Child silhouettes (if any) will become top-level categories.`
      )
    ) {
      return;
    }

    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await deleteCategoryAction(cat.id);
      if (!res.ok) {
        setError(res.error ?? "Unable to delete category.");
        return;
      }
      if (editingId === cat.id) resetToNew();
      setSuccessMsg(`Deleted "${cat.name}".`);
      router.refresh();
    });
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Categories &amp; Silhouettes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize top-level sneaker categories (e.g. Lifestyle, Basketball,
            Running) and nested silhouettes (e.g. Air Jordan 1, Dunk, Samba).
          </p>
        </div>

        <button
          type="button"
          onClick={resetToNew}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[4px] bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4 stroke-[2]" />
          <span>New Category / Silhouette</span>
        </button>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left Hierarchy Table (7 cols) */}
        <section className="rounded-[8px] border border-border bg-background p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-display text-base font-semibold text-foreground">
              Category Hierarchy
            </h2>
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {categories.length} entries
            </span>
          </div>

          <div className="overflow-x-auto rounded-[6px] border border-border">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-background-alt">
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Name
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Type
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Sneakers
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orderedCategories.map((cat) => {
                  const isChild = Boolean(cat.parentId);
                  const active = editingId === cat.id;
                  return (
                    <tr
                      key={cat.id}
                      className={cn(
                        "transition-colors hover:bg-background-alt/60",
                        active && "bg-background-alt"
                      )}
                    >
                      <td className="px-4 py-3">
                        <div
                          className={cn(
                            "flex items-center gap-2",
                            isChild && "pl-5"
                          )}
                        >
                          {isChild && (
                            <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          )}
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {cat.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              /{cat.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                            isChild
                              ? "border-border bg-background text-muted-foreground"
                              : "border-primary/30 bg-surface text-primary"
                          )}
                        >
                          {isChild
                            ? `Silhouette · ${cat.parentName ?? "Child"}`
                            : "Main Category"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-foreground tabular-nums">
                        {cat.productCount}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => loadCategory(cat)}
                            aria-label={`Edit ${cat.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground"
                          >
                            <Pencil className="h-3.5 w-3.5 stroke-[1.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cat)}
                            disabled={isPending}
                            aria-label={`Delete ${cat.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-background text-muted-foreground hover:border-destructive hover:text-destructive disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Create/Edit Card (5 cols) */}
        <section className="rounded-[8px] border border-border bg-background p-6 xl:col-span-5">
          <div className="mb-5 flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 stroke-[1.5] text-primary" />
              <h2 className="font-display text-base font-semibold text-foreground">
                {editingId === "NEW"
                  ? "Add Category or Silhouette"
                  : `Edit: ${name}`}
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

          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="cat-name"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Name
              </label>
              <input
                id="cat-name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                placeholder="e.g. Air Jordan 1 Low"
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label
                htmlFor="cat-slug"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                URL Slug
              </label>
              <input
                id="cat-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(
                    e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
                  );
                }}
                placeholder="air-jordan-1-low"
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label
                htmlFor="cat-parent"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Parent Category (Leave blank for Main Category)
              </label>
              <select
                id="cat-parent"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">None — Top-Level Main Category</option>
                {parentOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cat-image"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Thumbnail URL (Optional)
              </label>
              <input
                id="cat-image"
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/images/stitch/... or Cloudinary URL"
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label
                htmlFor="cat-desc"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Description
              </label>
              <textarea
                id="cat-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Collection or silhouette notes..."
                className="w-full rounded-[4px] border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {editingId === "NEW" ? "Create Category" : "Save Changes"}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
