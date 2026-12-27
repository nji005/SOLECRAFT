import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { parseBrandSizeGuide } from "./brand.service";
import { sortVariantsByEuSize } from "./variant.service";
import type {
  BannerItem,
  BrandSummary,
  CatalogQueryParams,
  CatalogResult,
  CategorySummary,
  HomepageData,
  ProductCardItem,
  ProductDetailItem,
  ProductVariantSummary,
  SearchSuggestionItem,
} from "@/shared/types/product";

type ProductQueryRow = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  colorway: string;
  gender: "MEN" | "WOMEN" | "UNISEX" | "KIDS";
  isFeatured: boolean;
  isBestSeller: boolean;
  createdAt?: Date;
  brand: {
    name: string;
    slug: string;
  };
  category: {
    name: string;
    slug: string;
  };
  images: Array<{
    url: string;
    isPrimary: boolean;
    sortOrder: number;
  }>;
  variants: Array<{
    id: string;
    sizeEu: string;
    sizeUs: string;
    sizeUk: string;
    sizeCm: string;
    skuVariant: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    availabilityType: "READY_STOCK" | "PRE_ORDER";
    poEtaDays: number | null;
  }>;
  reviews?: Array<{ rating: number }>;
};

function mapProductToCard(product: ProductQueryRow): ProductCardItem {
  const variants = product.variants;
  const inStockVariants = variants.filter((v) => v.stock > 0);
  const pricePool = inStockVariants.length > 0 ? inStockVariants : variants;

  const sortedByPrice = [...pricePool].sort((a, b) => a.price - b.price);
  const cheapest = sortedByPrice[0] ?? null;
  const priciest = sortedByPrice[sortedByPrice.length - 1] ?? null;

  const defaultReady = [...inStockVariants]
    .filter((v) => v.availabilityType === "READY_STOCK")
    .sort((a, b) => a.price - b.price)[0];
  const defaultRaw = defaultReady ?? cheapest;

  const defaultVariant: ProductVariantSummary | null = defaultRaw
    ? {
        id: defaultRaw.id,
        sizeEu: defaultRaw.sizeEu,
        sizeUs: defaultRaw.sizeUs,
        sizeUk: defaultRaw.sizeUk,
        sizeCm: defaultRaw.sizeCm,
        skuVariant: defaultRaw.skuVariant,
        price: defaultRaw.price,
        compareAtPrice: defaultRaw.compareAtPrice,
        stock: defaultRaw.stock,
        availabilityType: defaultRaw.availabilityType,
        poEtaDays: defaultRaw.poEtaDays,
      }
    : null;

  const discountedVariants = pricePool.filter(
    (v) => v.compareAtPrice !== null && v.compareAtPrice > v.price
  );

  let bestCompareAt: number | null = null;
  let bestDiscountPercent: number | null = null;

  if (discountedVariants.length > 0) {
    const topDeal = discountedVariants.reduce((best, curr) => {
      const bestPct =
        best.compareAtPrice && best.compareAtPrice > 0
          ? (best.compareAtPrice - best.price) / best.compareAtPrice
          : 0;
      const currPct =
        curr.compareAtPrice && curr.compareAtPrice > 0
          ? (curr.compareAtPrice - curr.price) / curr.compareAtPrice
          : 0;
      return currPct > bestPct ? curr : best;
    });
    bestCompareAt = topDeal.compareAtPrice;
    if (topDeal.compareAtPrice && topDeal.compareAtPrice > topDeal.price) {
      bestDiscountPercent = Math.round(
        ((topDeal.compareAtPrice - topDeal.price) / topDeal.compareAtPrice) *
          100
      );
    }
  }

  const readyVariants = inStockVariants.filter(
    (v) => v.availabilityType === "READY_STOCK"
  );
  const preOrderVariants = inStockVariants.filter(
    (v) => v.availabilityType === "PRE_ORDER"
  );

  const poEtas = preOrderVariants
    .map((v) => v.poEtaDays)
    .filter((eta): eta is number => eta !== null);

  const primaryImage =
    product.images.find((img) => img.isPrimary) ?? product.images[0] ?? null;

  const reviewsList = product.reviews ?? [];
  const reviewCount = reviewsList.length;
  const averageRating =
    reviewCount > 0
      ? Math.round(
          (reviewsList.reduce((sum, r) => sum + r.rating, 0) / reviewCount) * 10
        ) / 10
      : null;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    colorway: product.colorway,
    gender: product.gender,
    brandName: product.brand.name,
    brandSlug: product.brand.slug,
    categoryName: product.category.name,
    categorySlug: product.category.slug,
    primaryImageUrl: primaryImage?.url ?? null,
    isFeatured: product.isFeatured,
    isBestSeller: product.isBestSeller,
    minPrice: cheapest?.price ?? 0,
    maxPrice: priciest?.price ?? 0,
    compareAtPrice: bestCompareAt,
    discountPercent: bestDiscountPercent,
    hasReadyStock: readyVariants.length > 0,
    hasPreOrder: preOrderVariants.length > 0,
    minPoEtaDays: poEtas.length > 0 ? Math.min(...poEtas) : null,
    totalStock: variants.reduce((sum, v) => sum + v.stock, 0),
    variantCount: variants.length,
    averageRating,
    reviewCount,
    defaultVariant,
  };
}

const productCardInclude = {
  brand: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true } },
  images: {
    select: { url: true, isPrimary: true, sortOrder: true },
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
  },
  variants: {
    select: {
      id: true,
      sizeEu: true,
      sizeUs: true,
      sizeUk: true,
      sizeCm: true,
      skuVariant: true,
      price: true,
      compareAtPrice: true,
      stock: true,
      availabilityType: true,
      poEtaDays: true,
    },
    orderBy: { price: "asc" as const },
  },
  reviews: {
    select: { rating: true },
  },
};

export async function getHomepageData(): Promise<HomepageData> {
  const [banners, brandsRaw, silhouettesRaw, productsRaw] = await Promise.all([
    db.banner.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
    db.brand.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
    }),
    db.category.findMany({
      where: { parentId: { not: null } },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
    }),
    db.product.findMany({
      where: { isActive: true },
      include: productCardInclude,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const allProducts = productsRaw.map(mapProductToCard);

  const heroBannersRaw = banners.filter((b) => b.placement === "HERO");
  const heroBannerRaw = heroBannersRaw[0] ?? null;
  const promoBannerRaw =
    banners.find(
      (b) => b.placement === "PROMO" || b.placement === "PROMO_STRIP"
    ) ?? null;

  const toBannerItem = (
    b: (typeof banners)[number] | null
  ): BannerItem | null =>
    b
      ? {
          id: b.id,
          title: b.title,
          subtitle: b.subtitle,
          badgeText: b.badgeText,
          ctaLabel: b.ctaLabel,
          ctaHref: b.ctaHref,
          imageUrl: b.imageUrl,
          placement: b.placement,
        }
      : null;

  const heroBanners = heroBannersRaw
    .map((b) => toBannerItem(b))
    .filter((b): b is BannerItem => b !== null);

  const brands: BrandSummary[] = brandsRaw.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    logoUrl: b.logoUrl,
    description: b.description,
    productCount: b._count.products,
  }));

  const silhouettes: CategorySummary[] = silhouettesRaw.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    parentId: c.parentId,
    productCount: c._count.products,
  }));

  const featuredProducts = allProducts
    .filter((p) => p.isFeatured)
    .slice(0, 4);
  const bestSellers = allProducts
    .filter((p) => p.isBestSeller)
    .slice(0, 8);
  const newArrivals = allProducts.slice(0, 8);
  const stealDeals = allProducts
    .filter((p) => p.discountPercent !== null && p.discountPercent > 0)
    .sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0))
    .slice(0, 4);

  return {
    heroBanner: toBannerItem(heroBannerRaw),
    heroBanners,
    promoBanner: toBannerItem(promoBannerRaw),
    brands,
    silhouettes,
    featuredProducts,
    bestSellers,
    newArrivals,
    stealDeals,
  };
}

export async function getCatalogProducts(
  params: CatalogQueryParams
): Promise<CatalogResult> {
  const pageSize = Math.min(24, Math.max(1, params.pageSize ?? 9));
  const currentPage = Math.max(1, params.page ?? 1);

  // Build Prisma WHERE filters
  const where: Prisma.ProductWhereInput = {
    isActive: true,
  };

  if (params.brands && params.brands.length > 0) {
    where.brand = { slug: { in: params.brands } };
  }

  if (params.categories && params.categories.length > 0) {
    where.category = {
      OR: [
        { slug: { in: params.categories } },
        { parent: { slug: { in: params.categories } } },
      ],
    };
  }

  if (params.gender) {
    // Allow UNISEX products when filtering MEN or WOMEN for better discovery
    if (params.gender === "MEN" || params.gender === "WOMEN") {
      where.gender = { in: [params.gender, "UNISEX"] };
    } else {
      where.gender = params.gender;
    }
  }

  if (params.featuredOnly) {
    where.isFeatured = true;
  }

  if (params.q && params.q.trim().length > 0) {
    const query = params.q.trim();
    where.OR = [
      { sku: { contains: query } },
      { name: { contains: query } },
      { colorway: { contains: query } },
      { brand: { name: { contains: query } } },
      { category: { name: { contains: query } } },
    ];
  }

  // Variant-level conditions (size, availability, price range, stealDeal)
  const variantFilter: Prisma.ProductVariantWhereInput = {
    stock: { gt: 0 },
  };
  let hasVariantFilter = false;

  if (params.availability) {
    variantFilter.availabilityType = params.availability;
    hasVariantFilter = true;
  }

  if (params.size) {
    // Match exact integer EU size or fractional EU sizes starting with that integer (e.g. "42" matches "42", "42.5", "42 2/3")
    variantFilter.OR = [
      { sizeEu: params.size },
      { sizeEu: { startsWith: `${params.size}.` } },
      { sizeEu: { startsWith: `${params.size} ` } },
    ];
    hasVariantFilter = true;
  }

  if (params.minPrice !== null && params.minPrice !== undefined) {
    variantFilter.price = {
      ...(typeof variantFilter.price === "object" ? variantFilter.price : {}),
      gte: params.minPrice,
    };
    hasVariantFilter = true;
  }

  if (params.maxPrice !== null && params.maxPrice !== undefined) {
    variantFilter.price = {
      ...(typeof variantFilter.price === "object" ? variantFilter.price : {}),
      lte: params.maxPrice,
    };
    hasVariantFilter = true;
  }

  if (params.stealDealOnly) {
    variantFilter.compareAtPrice = { not: null };
    hasVariantFilter = true;
  }

  const sort = params.sort ?? "bestseller";
  const isPriceSort = sort === "price_asc" || sort === "price_desc";
  const effectiveVariantFilter: Prisma.ProductVariantWhereInput =
    hasVariantFilter ? variantFilter : { stock: { gt: 0 } };

  if (hasVariantFilter || isPriceSort) {
    where.variants = { some: effectiveVariantFilter };
  }

  // Count total matching products and fetch facet metadata in parallel
  const [
    totalCount,
    brandsRaw,
    categoriesRaw,
    readyCount,
    preOrderCount,
    priceAgg,
  ] = await Promise.all([
    db.product.count({ where }),
    db.brand.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
      },
    }),
    db.category.findMany({
      where: { parentId: { not: null } },
      orderBy: { name: "asc" },
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
      },
    }),
    db.product.count({
      where: {
        isActive: true,
        variants: { some: { availabilityType: "READY_STOCK", stock: { gt: 0 } } },
      },
    }),
    db.product.count({
      where: {
        isActive: true,
        variants: { some: { availabilityType: "PRE_ORDER", stock: { gt: 0 } } },
      },
    }),
    db.productVariant.aggregate({
      where: { stock: { gt: 0 }, product: { isActive: true } },
      _min: { price: true },
      _max: { price: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const skip = (safePage - 1) * pageSize;

  let pagedItems: ProductCardItem[] = [];

  if (totalCount > 0) {
    if (isPriceSort) {
      // Database-level aggregation & pagination using the exact same variant/product filter as totalCount
      const grouped = await db.productVariant.groupBy({
        by: ["productId"],
        where: {
          ...effectiveVariantFilter,
          product: where,
        },
        _min: { price: true },
        orderBy: {
          _min: { price: sort === "price_asc" ? "asc" : "desc" },
        },
        skip,
        take: pageSize,
      });

      const orderedIds = grouped.map((g) => g.productId);
      if (orderedIds.length > 0) {
        const fetched = await db.product.findMany({
          where: { id: { in: orderedIds } },
          include: productCardInclude,
        });
        const byId = new Map(fetched.map((p) => [p.id, mapProductToCard(p)]));
        pagedItems = orderedIds
          .map((id) => byId.get(id))
          .filter((item): item is ProductCardItem => Boolean(item));
      }
    } else {
      const orderBy: Prisma.ProductOrderByWithRelationInput[] =
        sort === "newest"
          ? [{ createdAt: "desc" }]
          : [{ isBestSeller: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }];

      const pageRaw = await db.product.findMany({
        where,
        include: productCardInclude,
        orderBy,
        skip,
        take: pageSize,
      });

      pagedItems = pageRaw.map(mapProductToCard);
    }
  }

  return {
    items: pagedItems,
    totalCount,
    totalPages,
    page: safePage,
    pageSize,
    facets: {
      readyStockCount: readyCount,
      preOrderCount,
      brands: brandsRaw.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        logoUrl: b.logoUrl,
        description: b.description,
        productCount: b._count.products,
      })),
      categories: categoriesRaw.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        parentId: c.parentId,
        productCount: c._count.products,
      })),
      sizes: ["38", "39", "40", "41", "42", "43", "44", "45"],
      minAvailablePrice: priceAgg._min.price ?? 1000000,
      maxAvailablePrice: priceAgg._max.price ?? 8000000,
    },
  };
}

export async function getProductDetailBySlug(
  slug: string
): Promise<ProductDetailItem | null> {
  const product = await db.product.findFirst({
    where: { slug, isActive: true },
    include: {
      brand: true,
      category: true,
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
      variants: true,
    },
  });

  if (!product) return null;

  const [relatedRaw, reviewsRaw, reviewAgg] = await Promise.all([
    db.product.findMany({
      where: {
        isActive: true,
        id: { not: product.id },
        OR: [{ brandId: product.brandId }, { isBestSeller: true }],
      },
      include: productCardInclude,
      take: 4,
      orderBy: [{ isBestSeller: "desc" }, { createdAt: "desc" }],
    }),
    db.review.findMany({
      where: { productId: product.id },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    db.review.aggregate({
      where: { productId: product.id },
      _count: { _all: true },
      _avg: { rating: true },
    }),
  ]);

  const reviewCount = reviewAgg._count._all;
  const averageRating =
    reviewCount > 0 && reviewAgg._avg.rating !== null
      ? Math.round(reviewAgg._avg.rating * 10) / 10
      : null;

  const sortedVariants: ProductVariantSummary[] = sortVariantsByEuSize(
    product.variants
  ).map((v) => ({
    id: v.id,
    sizeEu: v.sizeEu,
    sizeUs: v.sizeUs,
    sizeUk: v.sizeUk,
    sizeCm: v.sizeCm,
    skuVariant: v.skuVariant,
    price: v.price,
    compareAtPrice: v.compareAtPrice,
    stock: v.stock,
    availabilityType: v.availabilityType,
    poEtaDays: v.poEtaDays,
  }));

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    colorway: product.colorway,
    gender: product.gender,
    description: product.description,
    isFeatured: product.isFeatured,
    isBestSeller: product.isBestSeller,
    averageRating,
    reviewCount,
    reviews: reviewsRaw.map((r) => ({
      id: r.id,
      reviewerName: r.user.name,
      rating: r.rating,
      comment: r.comment,
      photoUrl: r.photoUrl,
      createdAt: r.createdAt.toISOString(),
    })),
    brand: {
      id: product.brand.id,
      name: product.brand.name,
      slug: product.brand.slug,
      sizeGuide: parseBrandSizeGuide(product.brand.sizeGuideJson),
    },
    category: {
      id: product.category.id,
      name: product.category.name,
      slug: product.category.slug,
    },
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      publicId: img.publicId,
      altText: img.altText,
      sortOrder: img.sortOrder,
      isPrimary: img.isPrimary,
    })),
    variants: sortedVariants,
    relatedProducts: relatedRaw.map(mapProductToCard),
  };
}

export async function searchProductsQuick(
  rawQuery: string,
  limit = 6
): Promise<SearchSuggestionItem[]> {
  const query = rawQuery.trim();
  if (query.length < 1) return [];

  const rows = await db.product.findMany({
    where: {
      isActive: true,
      OR: [
        { sku: { contains: query } },
        { name: { contains: query } },
        { colorway: { contains: query } },
        { brand: { name: { contains: query } } },
        { category: { name: { contains: query } } },
      ],
    },
    include: productCardInclude,
    take: limit,
  });

  const lowerQ = query.toLowerCase();
  const mapped = rows.map(mapProductToCard);

  // Rank exact / prefix SKU matches first
  mapped.sort((a, b) => {
    const aExactSku = a.sku.toLowerCase() === lowerQ ? 1 : 0;
    const bExactSku = b.sku.toLowerCase() === lowerQ ? 1 : 0;
    if (aExactSku !== bExactSku) return bExactSku - aExactSku;
    const aPrefixSku = a.sku.toLowerCase().startsWith(lowerQ) ? 1 : 0;
    const bPrefixSku = b.sku.toLowerCase().startsWith(lowerQ) ? 1 : 0;
    if (aPrefixSku !== bPrefixSku) return bPrefixSku - aPrefixSku;
    return 0;
  });

  return mapped.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    colorway: p.colorway,
    brandName: p.brandName,
    primaryImageUrl: p.primaryImageUrl,
    minPrice: p.minPrice,
    hasReadyStock: p.hasReadyStock,
  }));
}
