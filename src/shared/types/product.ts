import type { BrandSizeGuide } from "./size-guide";

export type GenderType = "MEN" | "WOMEN" | "UNISEX" | "KIDS";
export type AvailabilityStatus = "READY_STOCK" | "PRE_ORDER";
export type CatalogSortOption =
  | "bestseller"
  | "newest"
  | "price_asc"
  | "price_desc";

export interface ProductVariantSummary {
  id: string;
  sizeEu: string;
  sizeUs: string;
  sizeUk: string;
  sizeCm: string;
  skuVariant: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  availabilityType: AvailabilityStatus;
  poEtaDays: number | null;
}

export interface ProductImageItem {
  id: string;
  url: string;
  publicId: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductCardItem {
  id: string;
  name: string;
  slug: string;
  sku: string;
  colorway: string;
  gender: GenderType;
  brandName: string;
  brandSlug: string;
  categoryName: string;
  categorySlug: string;
  primaryImageUrl: string | null;
  isFeatured: boolean;
  isBestSeller: boolean;
  minPrice: number;
  maxPrice: number;
  compareAtPrice: number | null;
  discountPercent: number | null;
  hasReadyStock: boolean;
  hasPreOrder: boolean;
  minPoEtaDays: number | null;
  totalStock: number;
  variantCount: number;
  averageRating: number | null;
  reviewCount: number;
  defaultVariant: ProductVariantSummary | null;
}

export interface BrandSummary {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  description: string | null;
  productCount: number;
}

export interface BrandWithSizeGuide extends BrandSummary {
  sizeGuide: BrandSizeGuide;
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  productCount: number;
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  imageUrl: string;
  placement: string;
}

export interface HomepageData {
  heroBanner: BannerItem | null;
  heroBanners: BannerItem[];
  promoBanner: BannerItem | null;
  brands: BrandSummary[];
  silhouettes: CategorySummary[];
  featuredProducts: ProductCardItem[];
  bestSellers: ProductCardItem[];
  newArrivals: ProductCardItem[];
  stealDeals: ProductCardItem[];
}

export interface CatalogQueryParams {
  brands?: string[];
  categories?: string[];
  gender?: GenderType | null;
  size?: string | null;
  availability?: AvailabilityStatus | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  sort?: CatalogSortOption;
  page?: number;
  pageSize?: number;
  q?: string | null;
  stealDealOnly?: boolean;
  featuredOnly?: boolean;
}

export interface CatalogFacets {
  readyStockCount: number;
  preOrderCount: number;
  brands: BrandSummary[];
  categories: CategorySummary[];
  sizes: string[];
  minAvailablePrice: number;
  maxAvailablePrice: number;
}

export interface CatalogResult {
  items: ProductCardItem[];
  totalCount: number;
  totalPages: number;
  page: number;
  pageSize: number;
  facets: CatalogFacets;
}

export interface ProductReviewItem {
  id: string;
  reviewerName: string;
  rating: number;
  comment: string;
  photoUrl: string | null;
  createdAt: string;
}

export interface ProductDetailItem {
  id: string;
  name: string;
  slug: string;
  sku: string;
  colorway: string;
  gender: GenderType;
  description: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  averageRating: number | null;
  reviewCount: number;
  reviews: ProductReviewItem[];
  brand: {
    id: string;
    name: string;
    slug: string;
    sizeGuide: BrandSizeGuide;
  };
  category: {
    id: string;
    name: string;
    slug: string;
  };
  images: ProductImageItem[];
  variants: ProductVariantSummary[];
  relatedProducts: ProductCardItem[];
}

export interface SearchSuggestionItem {
  id: string;
  name: string;
  slug: string;
  sku: string;
  colorway: string;
  brandName: string;
  primaryImageUrl: string | null;
  minPrice: number;
  hasReadyStock: boolean;
}
