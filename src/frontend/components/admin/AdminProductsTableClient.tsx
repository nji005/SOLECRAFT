"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import type { AdminProductListItem } from "@/shared/types/admin";
import {
  deleteAdminProductAction,
  toggleProductActiveAction,
} from "@/app/actions/admin-product.actions";
import { SneakerImage } from "@/frontend/components/storefront/SneakerImage";
import { formatIDR } from "@/shared/utils/format-currency";
import { cn } from "@/frontend/lib/utils";

interface AdminProductsTableClientProps {
  initialProducts: AdminProductListItem[];
  initialQuery: string;
}

export function AdminProductsTableClient({
  initialProducts,
  initialQuery,
}: AdminProductsTableClientProps) {
  const router = useRouter();
  const [products, setProducts] = React.useState(initialProducts);
  const [query, setQuery] = React.useState(initialQuery);
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "ACTIVE" | "HIDDEN" | "LOW_STOCK"
  >("ALL");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  const filteredProducts = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === "ACTIVE" && !p.isActive) return false;
      if (statusFilter === "HIDDEN" && p.isActive) return false;
      if (statusFilter === "LOW_STOCK" && p.lowStockSizes === 0) return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.colorway.toLowerCase().includes(q)
      );
    });
  }, [products, query, statusFilter]);

  async function handleToggleActive(product: AdminProductListItem) {
    setFeedbackError(null);
    setBusyId(product.id);
    const nextActive = !product.isActive;

    setProducts((prev) =>
      prev.map((item) =>
        item.id === product.id ? { ...item, isActive: nextActive } : item
      )
    );

    const res = await toggleProductActiveAction(product.id, nextActive);
    setBusyId(null);

    if (!res.ok) {
      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id
            ? { ...item, isActive: product.isActive }
            : item
        )
      );
      setFeedbackError(res.error ?? "Failed to update visibility.");
    } else {
      router.refresh();
    }
  }

  async function handleDelete(product: AdminProductListItem) {
    const confirmed = window.confirm(
      `Delete "${product.name}" (${product.sku}) and its size variants permanently?`
    );
    if (!confirmed) return;

    setFeedbackError(null);
    setBusyId(product.id);
    const res = await deleteAdminProductAction(product.id);
    setBusyId(null);

    if (!res.ok) {
      setFeedbackError(res.error ?? "Failed to delete sneaker.");
      return;
    }

    setProducts((prev) => prev.filter((item) => item.id !== product.id));
    router.refresh();
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8">
      {/* Top Bar */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Products &amp; Variants
          </h1>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            {products.length} sneakers in catalog · Manage per-size IDR pricing,
            stock &amp; Ready/PO availability.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[4px] bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4 stroke-[2]" aria-hidden="true" />
          <span>Add Sneaker</span>
        </Link>
      </header>

      {feedbackError && (
        <div
          role="alert"
          className="rounded-[6px] border border-badge-deal-border bg-badge-deal-bg px-4 py-3 text-sm font-medium text-destructive"
        >
          {feedbackError}
        </div>
      )}

      {/* Main Flat White Card Table */}
      <section className="rounded-[8px] border border-border bg-background p-6">
        {/* Toolbar: Search + Filter Tabs */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sneaker name, brand, colorway, or SKU..."
              aria-label="Search products"
              className="h-10 w-full rounded-[4px] border border-border bg-background-alt pr-3.5 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-[4px] border border-border bg-background-alt p-1"
            role="tablist"
            aria-label="Filter products"
          >
            {(
              [
                { key: "ALL", label: "All" },
                { key: "ACTIVE", label: "Active" },
                { key: "HIDDEN", label: "Hidden" },
                { key: "LOW_STOCK", label: "Low Stock" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={cn(
                  "rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors duration-150",
                  statusFilter === tab.key
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-[6px] border border-border">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-background-alt">
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Sneaker
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  SKU / Style
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Brand / Silhouette
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Price Range (IDR)
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Variants &amp; Stock
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    No sneakers match your current search or filter.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="transition-colors hover:bg-background-alt/60"
                  >
                    {/* Thumbnail + Name + Colorway */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[6px] border border-border bg-surface">
                          <SneakerImage
                            src={product.imageUrl}
                            alt={product.name}
                            sku={product.sku}
                            sizes="48px"
                          />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            className="block truncate text-sm font-semibold text-foreground hover:text-primary"
                          >
                            {product.name}
                          </Link>
                          <p className="truncate text-xs text-muted-foreground">
                            {product.colorway}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* SKU */}
                    <td className="px-4 py-3.5 text-xs font-medium text-foreground tabular-nums">
                      {product.sku}
                    </td>

                    {/* Brand & Category */}
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-foreground">
                        {product.brandName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {product.categoryName} · {product.gender}
                      </p>
                    </td>

                    {/* Price Range */}
                    <td className="px-4 py-3.5 text-xs font-semibold text-foreground tabular-nums">
                      {product.minPrice === product.maxPrice
                        ? formatIDR(product.minPrice)
                        : `${formatIDR(product.minPrice)} – ${formatIDR(product.maxPrice)}`}
                    </td>

                    {/* Variants & Stock */}
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-0.5 text-xs tabular-nums">
                        <span className="font-medium text-foreground">
                          {product.variantCount} sizes · {product.totalStock}{" "}
                          units
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          <span className="text-badge-ready-fg">
                            {product.readyCount} Ready
                          </span>
                          {" / "}
                          <span className="text-badge-po-fg">
                            {product.poCount} PO
                          </span>
                        </span>
                        {product.lowStockSizes > 0 && (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-destructive">
                            <AlertTriangle
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            {product.lowStockSizes} low-stock size
                            {product.lowStockSizes > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Active Switch */}
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={product.isActive}
                        disabled={busyId === product.id}
                        onClick={() => handleToggleActive(product)}
                        className="inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span
                          className={cn(
                            "relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors duration-150",
                            product.isActive ? "bg-primary" : "bg-secondary"
                          )}
                        >
                          <span
                            className={cn(
                              "inline-block h-4 w-4 rounded-full bg-background transition-transform duration-150",
                              product.isActive
                                ? "translate-x-4"
                                : "translate-x-0"
                            )}
                          />
                        </span>
                        <span
                          className={cn(
                            "text-xs font-medium",
                            product.isActive
                              ? "text-badge-ready-fg"
                              : "text-muted-foreground"
                          )}
                        >
                          {product.isActive ? "Active" : "Hidden"}
                        </span>
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                        >
                          <Pencil
                            className="h-3.5 w-3.5 stroke-[1.5]"
                            aria-hidden="true"
                          />
                          <span>Edit</span>
                        </Link>
                        <Link
                          href={`/products/${product.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`View ${product.name} on storefront`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-background text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                        >
                          <ExternalLink
                            className="h-3.5 w-3.5 stroke-[1.5]"
                            aria-hidden="true"
                          />
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === product.id}
                          onClick={() => handleDelete(product)}
                          aria-label={`Delete ${product.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-background text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:opacity-40"
                        >
                          <Trash2
                            className="h-3.5 w-3.5 stroke-[1.5]"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
