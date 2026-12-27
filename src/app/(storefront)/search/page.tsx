import type { Metadata } from "next";
import { getCatalogProducts } from "@/server/services/product.service";
import { getUserWishlistIdsAction } from "@/app/actions/wishlist.actions";
import {
  parseCatalogSearchParams,
  type RawSearchParams,
} from "@/shared/utils/catalog-params";
import { CatalogView } from "@/frontend/components/storefront/CatalogView";

export const dynamic = "force-dynamic";

interface SearchPageProps {
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const raw = await searchParams;
  const q = typeof raw.q === "string" ? raw.q.trim() : "";
  return {
    title: q ? `Search: ${q}` : "Search Sneakers",
    description:
      "Search authentic multi-brand sneakers by model name, brand, colorway, or factory SKU style code.",
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const rawParams = await searchParams;
  const parsed = parseCatalogSearchParams(rawParams);
  const query = parsed.q?.trim() ?? "";

  const [result, wishlistIds] = await Promise.all([
    getCatalogProducts(parsed),
    getUserWishlistIdsAction(),
  ]);

  return (
    <CatalogView
      eyebrow="SEARCH RESULTS"
      title={query ? `Results for "${query}"` : "Search Sneakers"}
      breadcrumbLabel={query ? `Search: ${query}` : "Search"}
      basePath="/search"
      result={result}
      activeParams={parsed}
      wishlistIds={wishlistIds}
      rawSearchParams={rawParams}
    />
  );
}
