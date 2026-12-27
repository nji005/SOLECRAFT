import "server-only";
import { db } from "@/server/db";
import type { ProductVariantSummary } from "@/shared/types/product";

/**
 * Parses EU sneaker sizes (e.g. "38.5", "40", "41 1/3", "42 2/3") into a sortable numeric value.
 */
export function parseEuSizeSortValue(sizeEu: string): number {
  const trimmed = sizeEu.trim();
  const fractionMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s+(\d+)\/(\d+)$/);
  if (fractionMatch) {
    const whole = parseFloat(fractionMatch[1]);
    const num = parseFloat(fractionMatch[2]);
    const den = parseFloat(fractionMatch[3]);
    return den > 0 ? whole + num / den : whole;
  }
  const parsed = parseFloat(trimmed);
  return Number.isFinite(parsed) ? parsed : 999;
}

export function sortVariantsByEuSize<T extends { sizeEu: string }>(
  variants: T[]
): T[] {
  return [...variants].sort(
    (a, b) => parseEuSizeSortValue(a.sizeEu) - parseEuSizeSortValue(b.sizeEu)
  );
}

export async function getVariantsByProductId(
  productId: string
): Promise<ProductVariantSummary[]> {
  const rows = await db.productVariant.findMany({
    where: { productId },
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
  });

  return sortVariantsByEuSize(rows);
}

export async function getVariantStockSnapshot(variantIds: string[]) {
  if (variantIds.length === 0) return [];
  return db.productVariant.findMany({
    where: { id: { in: variantIds } },
    select: {
      id: true,
      price: true,
      stock: true,
      availabilityType: true,
      sizeEu: true,
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
          isActive: true,
        },
      },
    },
  });
}

export async function getDistinctEuSizes(): Promise<string[]> {
  const rows = await db.productVariant.findMany({
    where: {
      stock: { gt: 0 },
      product: { isActive: true },
    },
    select: { sizeEu: true },
    distinct: ["sizeEu"],
  });

  return sortVariantsByEuSize(rows).map((r) => r.sizeEu);
}
