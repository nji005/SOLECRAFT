import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type {
  CatalogQueryParams,
  CatalogResult,
} from "@/shared/types/product";
import { FilterSidebar, MobileCatalogStickyBar } from "./FilterSidebar";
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

/**
 * Keeps mobile pagination to at most 3 visible page pills so it never overflows at 390px.
 */
function getMobileVisiblePages(
  currentPage: number,
  totalPages: number
): number[] {
  if (totalPages <= 3) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (currentPage <= 1) return [1, 2, 3];
  if (currentPage >= totalPages)
    return [totalPages - 2, totalPages - 1, totalPages];
  return [currentPage - 1, currentPage, currentPage + 1];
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
  const currentSort = activeParams.sort ?? "bestseller";
  const mobilePages = getMobileVisiblePages(result.page, result.totalPages);

  return (
    <div className="bg-background text-foreground">
      {/* Mobile Editorial Catalog Header Band (< lg, #F7F5F2) */}
      <section
        aria-label="Judul Katalog"
        className="border-b border-border bg-background-alt px-4 py-4 lg:hidden"
      >
        <nav
          aria-label="Breadcrumb"
          className="mb-1 text-[11px] text-muted-foreground"
        >
          <Link href="/" className="transition-colors hover:text-primary">
            Beranda
          </Link>
          <span className="mx-1" aria-hidden="true">
            /
          </span>
          <span className="font-medium text-foreground">{breadcrumbLabel}</span>
        </nav>
        <h1 className="font-display text-[22px] font-bold leading-snug tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
          {result.totalCount === 0
            ? "Tidak ada sneaker yang sesuai"
            : `Menampilkan ${startItem}–${endItem} dari ${result.totalCount} pasang`}
        </p>
      </section>

      {/* Mobile Sticky Filter & Sort Utility Bar + Active Pills (< lg) */}
      <MobileCatalogStickyBar
        facets={result.facets}
        activeParams={activeParams}
        currentSort={currentSort}
      />

      {/* Desktop Page Header Band (lg:, unchanged) */}
      <section className="hidden w-full border-b border-border bg-background lg:block">
        <div className="mx-auto flex w-full max-w-[1520px] flex-col gap-6 px-10 py-8 xl:px-12">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[12px] text-muted-foreground"
          >
            <Link href="/" className="transition-colors hover:text-primary">
              Beranda
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-foreground">
              {breadcrumbLabel}
            </span>
          </nav>

          <div className="flex flex-row items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold tracking-[0.12em] text-text-muted uppercase">
                {eyebrow}
              </span>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h1 className="font-display text-[50px] font-bold leading-[1.1] tracking-[-0.02em] text-foreground">
                  {title}
                </h1>
                <span className="text-[15px] text-muted-foreground tabular-nums">
                  {result.totalCount === 0
                    ? "Tidak ada pasangan yang cocok"
                    : `Menampilkan ${startItem}–${endItem} dari ${result.totalCount} pasang autentik`}
                </span>
              </div>
            </div>

            <CatalogSortDropdown currentSort={currentSort} />
          </div>

          <ActiveFilterChips
            activeParams={activeParams}
            facets={result.facets}
          />
        </div>
      </section>

      {/* Main Content Grid (Mobile 2-Col / Desktop 260px Sticky Sidebar + 3-Col Grid) */}
      <section
        id="catalog-grid"
        className="w-full bg-background pt-4 pb-6 lg:py-12"
      >
        <div className="mx-auto flex w-full max-w-[1520px] flex-col items-start gap-8 px-4 lg:flex-row lg:px-10 xl:px-12">
          <FilterSidebar facets={result.facets} activeParams={activeParams} />

          <div className="flex w-full flex-1 flex-col gap-8 lg:gap-12">
            {result.items.length === 0 ? (
              <div className="rounded-[8px] border border-border bg-background-alt px-6 py-14 text-center lg:py-16">
                <h2 className="font-display text-lg font-semibold text-foreground lg:text-xl">
                  Tidak ada sneaker yang sesuai filter
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground lg:text-[15px]">
                  Coba hapus sebagian filter atau jelajahi seluruh koleksi
                  terkurasi dari Nike, Jordan, Adidas, New Balance, dan ASICS.
                </p>
                <Link
                  href={basePath}
                  className="mt-6 inline-flex h-11 min-h-[44px] items-center justify-center rounded-[4px] bg-primary px-6 text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
                >
                  Reset Semua Filter
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-3 lg:gap-6">
                {result.items.map((product) => (
                  <CatalogProductCard
                    key={product.id}
                    product={product}
                    initialWishlisted={wishlistSet.has(product.id)}
                  />
                ))}
              </div>
            )}

            {/* Desktop Pagination Bar (lg:, unchanged) */}
            {result.totalPages > 1 && (
              <nav
                aria-label="Navigasi halaman katalog"
                className="hidden items-center justify-center gap-2 border-t border-border pt-8 lg:flex"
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
                    <ArrowLeft
                      className="h-3.5 w-3.5 stroke-[1.5]"
                      aria-hidden="true"
                    />
                    <span>Sebelumnya</span>
                  </Link>
                ) : (
                  <span className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-border bg-background-alt px-4 text-xs font-medium text-text-muted opacity-60">
                    <ArrowLeft
                      className="h-3.5 w-3.5 stroke-[1.5]"
                      aria-hidden="true"
                    />
                    <span>Sebelumnya</span>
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
                    <span>Selanjutnya</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 stroke-[1.5]"
                      aria-hidden="true"
                    />
                  </Link>
                ) : (
                  <span className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-border bg-background-alt px-4 text-xs font-medium text-text-muted opacity-60">
                    <span>Selanjutnya</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 stroke-[1.5]"
                      aria-hidden="true"
                    />
                  </span>
                )}
              </nav>
            )}
          </div>
        </div>
      </section>

      {/* Mobile Pagination Bar (< lg, #F7F5F2, zero overflow at 390px) */}
      {result.totalPages > 1 && (
        <nav
          aria-label="Navigasi halaman katalog"
          className="flex items-center justify-between gap-2 border-t border-border bg-background-alt px-4 py-5 lg:hidden"
        >
          {result.page > 1 ? (
            <Link
              href={buildPageHref(basePath, rawSearchParams, result.page - 1)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[4px] border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary"
            >
              ← Sebelumnya
            </Link>
          ) : (
            <span className="inline-flex min-h-[44px] shrink-0 cursor-not-allowed items-center justify-center rounded-[4px] border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground opacity-60">
              ← Sebelumnya
            </span>
          )}

          <div className="flex items-center gap-1.5">
            {mobilePages.map((pageNum) => {
              const isCurrent = pageNum === result.page;
              return (
                <Link
                  key={pageNum}
                  href={buildPageHref(basePath, rawSearchParams, pageNum)}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border text-xs tabular-nums transition-colors",
                    isCurrent
                      ? "border-primary bg-primary font-semibold text-white"
                      : "border-border bg-background font-medium text-foreground hover:border-primary"
                  )}
                >
                  {pageNum}
                </Link>
              );
            })}
          </div>

          {result.page < result.totalPages ? (
            <Link
              href={buildPageHref(basePath, rawSearchParams, result.page + 1)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[4px] border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary"
            >
              Selanjutnya →
            </Link>
          ) : (
            <span className="inline-flex min-h-[44px] shrink-0 cursor-not-allowed items-center justify-center rounded-[4px] border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground opacity-60">
              Selanjutnya →
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
