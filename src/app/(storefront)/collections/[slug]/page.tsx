import type { Metadata } from "next";
import { getCatalogProducts } from "@/server/services/product.service";
import { getUserWishlistIdsAction } from "@/app/actions/wishlist.actions";
import {
  parseCatalogSearchParams,
  type RawSearchParams,
} from "@/shared/utils/catalog-params";
import type { CatalogQueryParams } from "@/shared/types/product";
import { CatalogView } from "@/frontend/components/storefront/CatalogView";

export const dynamic = "force-dynamic";

interface CollectionConfig {
  eyebrow: string;
  title: string;
  overrides: Partial<CatalogQueryParams>;
}

const STATIC_COLLECTIONS: Record<string, CollectionConfig> = {
  "steal-deal": {
    eyebrow: "LIMITED OFFERS",
    title: "Steal Deal",
    overrides: { stealDealOnly: true },
  },
  "best-sellers": {
    eyebrow: "MOST WANTED",
    title: "Best Sellers",
    overrides: { sort: "bestseller" },
  },
  "new-arrivals": {
    eyebrow: "FRESH ROTATION",
    title: "New Arrivals",
    overrides: { sort: "newest" },
  },
  "ready-stock": {
    eyebrow: "SHIPS TODAY FROM JAKARTA",
    title: "Ready Stock",
    overrides: { availability: "READY_STOCK" },
  },
  "pre-order": {
    eyebrow: "GLOBAL PARTNER SOURCING",
    title: "Pre-Order Pairs",
    overrides: { availability: "PRE_ORDER" },
  },
  featured: {
    eyebrow: "EDITOR'S PICKS",
    title: "Featured Collection",
    overrides: { featuredOnly: true },
  },
};

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({
  params,
}: CollectionPageProps): Promise<Metadata> {
  const { slug } = await params;
  const preset = STATIC_COLLECTIONS[slug];
  const title =
    preset?.title ??
    slug
      .split("-")
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(" ");
  const description = `Explore curated ${title} authentic sneakers at SoleCraft Indonesia. 100% Legit Checked with transparent per-size IDR pricing.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/collections/${slug}`,
    },
    openGraph: {
      title: `${title} | SoleCraft Footwear`,
      description,
      url: `/collections/${slug}`,
    },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: CollectionPageProps) {
  const [{ slug }, rawParams] = await Promise.all([params, searchParams]);
  const parsed = parseCatalogSearchParams(rawParams);
  const preset = STATIC_COLLECTIONS[slug];

  const mergedParams: CatalogQueryParams = preset
    ? { ...parsed, ...preset.overrides }
    : {
        ...parsed,
        brands: parsed.brands?.length ? parsed.brands : [slug],
      };

  const title =
    preset?.title ??
    slug
      .split("-")
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(" ");

  const [result, wishlistIds] = await Promise.all([
    getCatalogProducts(mergedParams),
    getUserWishlistIdsAction(),
  ]);

  return (
    <CatalogView
      eyebrow={preset?.eyebrow ?? "CURATED COLLECTION"}
      title={title}
      breadcrumbLabel={title}
      basePath={`/collections/${slug}`}
      result={result}
      activeParams={mergedParams}
      wishlistIds={wishlistIds}
      rawSearchParams={rawParams}
    />
  );
}
