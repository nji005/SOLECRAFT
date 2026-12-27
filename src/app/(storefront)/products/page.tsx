import type { Metadata } from "next";
import { getCatalogProducts } from "@/server/services/product.service";
import { getUserWishlistIdsAction } from "@/app/actions/wishlist.actions";
import {
  parseCatalogSearchParams,
  type RawSearchParams,
} from "@/shared/utils/catalog-params";
import { CatalogView } from "@/frontend/components/storefront/CatalogView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All Sneakers",
  description:
    "Browse 100% authentic curated multi-brand sneakers with multi-dimensional filters, per-size IDR pricing, and Ready Stock / Pre-Order availability.",
};

interface ProductsPageProps {
  searchParams: Promise<RawSearchParams>;
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const rawParams = await searchParams;
  const parsed = parseCatalogSearchParams(rawParams);

  const [result, wishlistIds] = await Promise.all([
    getCatalogProducts(parsed),
    getUserWishlistIdsAction(),
  ]);

  return (
    <CatalogView
      eyebrow="CURATED CATALOG"
      title="All Sneakers"
      breadcrumbLabel="All Sneakers"
      basePath="/products"
      result={result}
      activeParams={parsed}
      wishlistIds={wishlistIds}
      rawSearchParams={rawParams}
    />
  );
}
