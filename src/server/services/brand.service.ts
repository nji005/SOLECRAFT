import "server-only";
import { db } from "@/server/db";
import type { BrandWithSizeGuide } from "@/shared/types/product";
import type { BrandSizeGuide } from "@/shared/types/size-guide";

export function parseBrandSizeGuide(raw: unknown): BrandSizeGuide {
  const candidate = raw as Partial<BrandSizeGuide> | null | undefined;
  return {
    unitNote: typeof candidate?.unitNote === "string" ? candidate.unitNote : "",
    fitNotes: typeof candidate?.fitNotes === "string" ? candidate.fitNotes : "",
    rows: Array.isArray(candidate?.rows) ? candidate.rows : [],
  };
}

export async function getAllBrandsWithSizeGuides(): Promise<
  BrandWithSizeGuide[]
> {
  const brands = await db.brand.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { products: { where: { isActive: true } } },
      },
    },
  });

  return brands.map((brand) => ({
    id: brand.id,
    name: brand.name,
    slug: brand.slug,
    logoUrl: brand.logoUrl,
    description: brand.description,
    productCount: brand._count.products,
    sizeGuide: parseBrandSizeGuide(brand.sizeGuideJson),
  }));
}

export async function getBrandBySlug(
  slug: string
): Promise<BrandWithSizeGuide | null> {
  const brand = await db.brand.findUnique({
    where: { slug },
    include: {
      _count: {
        select: { products: { where: { isActive: true } } },
      },
    },
  });

  if (!brand) return null;

  return {
    id: brand.id,
    name: brand.name,
    slug: brand.slug,
    logoUrl: brand.logoUrl,
    description: brand.description,
    productCount: brand._count.products,
    sizeGuide: parseBrandSizeGuide(brand.sizeGuideJson),
  };
}
