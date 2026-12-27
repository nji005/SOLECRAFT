import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type {
  CatalogQueryParams,
  CatalogResult,
} from "@/shared/types/product";
import { FilterSidebar } from "./FilterSidebar";
import { ActiveFilterChips, CatalogSortDropdown } from "./CatalogControls";
import { CatalogProductCard } from "./CatalogProductCard";
import { cn } from "@/frontend/lib/utils";

interface CatalogViewProps {
  eyebrow: string;
  title: string;
  breadcrumbLabel: string;
  basePath: string;
  result: CatalogResult;
  activeParams: CatalogQueryParams;
  wishlistIds: string[];
  rawSearchParams: Record<string, string | string[] | undefined>;
}

function buildPageHref(
  basePath: string,
  rawSearchParams: Record<string, string | string[] | undefined>,
  targetPage: number
): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(rawSearchParams)) {
    if (!value || key === "page") continue;
    const str = Array.isArray(value) ? value.join(",") : value;
    if (str) qs.set(key, str);
  }
  if (targetPage > 1) qs.set("page", String(targetPage));
  const query = qs.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function CatalogView({
  eyebrow,
  title,
  breadcrumbLabel,
  basePath,
  result,
  activeParams,
  wishlistIds,
  rawSearchParams,
}: CatalogViewProps) {
  const wishlistSet = new Set(wishlistIds);
  const startItem =
    result.totalCount === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const endItem = Math.min(result.totalCount, result.page * result.pageSize);

  return (
    <div className="bg-background text-foreground">
      {/* Page Header Band */}
      <section className="w-full border-b border-border bg-background">
        <div className="mx-auto flex w-full max-w-[1520px] flex-col gap-6 px-6 py-8 lg:px-10 xl:px-12">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[12px] text-muted-foreground"
          >
            <Link href="/" className="transition-colors hover:text-primary">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-foreground">
              {breadcrumbLabel}
            </span>
          </nav>

          {/* Title & Sort Row */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold tracking-[0.12em] text-text-muted uppercase">
                {eyebrow}
              </span>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h1 className="font-display text-[36px] font-bold leading-[1.1] tracking-[-0.02em] text-foreground sm:text-[50px]">
                  {title}
                </h1>
                <span className="text-[15px] text-muted-foreground tabular-nums">
                  {result.totalCount === 0
                    ? "No matching pairs"
                    : `Showing ${startItem}–${endItem} of ${result.totalCount} authentic pairs`}
                </span>
              </div>
            </div>

            <CatalogSortDropdown
              currentSort={activeParams.sort ?? "bestseller"}
            />
          </div>

          {/* Active Filter Pills */}
          <ActiveFilterChips
            activeParams={activeParams}
            facets={result.facets}
          />
        </div>
      </section>

      {/* Main 2-Column Content Grid (260px Sticky Sidebar + 3-Column Product Grid) */}
      <section id="catalog-grid" className="w-full bg-background py-12">
        <div className="mx-auto flex w-full max-w-[1520px] flex-col items-start gap-8 px-6 lg:flex-row lg:px-10 xl:px-12">
          <FilterSidebar facets={result.facets} activeParams={activeParams} />

          <div className="flex w-full flex-1 flex-col gap-12">
            {result.items.length === 0 ? (
              <div className="rounded-[8px] border border-border bg-background-alt px-6 py-16 text-center">
                <h2 className="font-display text-xl font-semibold text-foreground">
                  No sneakers match your current filters
                </h2>
                <p className="mx-auto mt-2 max-w-md text-[15px] text-muted-foreground">
                  Try removing one or more filters or explore all curated pairs
                  across Nike, Jordan, Adidas, New Balance, and ASICS.
                </p>
                <Link
                  href={basePath}
                  className="mt-6 inline-flex h-11 items-center justify-center rounded-[4px] bg-primary px-6 text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
                >
                  Reset All Filters
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {result.items.map((product) => (
                  <CatalogProductCard
                    key={product.id}
                    product={product}
                    initialWishlisted={wishlistSet.has(product.id)}
                  />
                ))}
              </div>
            )}

            {/* Pagination Bar */}
            {result.totalPages > 1 && (
              <nav
                aria-label="Catalog pagination"
                className="flex items-center justify-center gap-2 border-t border-border pt-8"
              >
                {result.page > 1 ? (
                  <Link
                    href={buildPageHref(
                      basePath,
                      rawSearchParams,
                      result.page - 1
                    )}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                    <span>Prev</span>
                  </Link>
                ) : (
                  <span className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-border bg-background-alt px-4 text-xs font-medium text-text-muted opacity-60">
                    <ArrowLeft className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                    <span>Prev</span>
                  </span>
                )}

                {Array.from({ length: result.totalPages }, (_, i) => i + 1).map(
                  (pageNum) => {
                    const isCurrent = pageNum === result.page;
                    return (
                      <Link
                        key={pageNum}
                        href={buildPageHref(basePath, rawSearchParams, pageNum)}
                        aria-current={isCurrent ? "page" : undefined}
                        className={cn(
                          "inline-flex h-10 w-10 items-center justify-center rounded-[4px] border text-xs font-semibold tabular-nums transition-colors",
                          isCurrent
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:border-primary hover:text-primary"
                        )}
                      >
                        {pageNum}
                      </Link>
                    );
                  }
                )}

                {result.page < result.totalPages ? (
                  <Link
                    href={buildPageHref(
                      basePath,
                      rawSearchParams,
                      result.page + 1
                    )}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-border bg-background-alt px-4 text-xs font-medium text-text-muted opacity-60">
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                  </span>
                )}
              </nav>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
