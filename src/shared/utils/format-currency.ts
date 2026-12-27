/**
 * Formats an integer amount in Indonesian Rupiah (IDR).
 * Example: 2499000 -> "Rp 2.499.000"
 */
export function formatIDR(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.abs(safeAmount));

  return safeAmount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

/**
 * Formats a price range in IDR for products with per-size pricing.
 * Example: (2499000, 3299000) -> "Rp 2.499.000 - Rp 3.299.000"
 * If min === max, returns a single formatted price.
 */
export function formatPriceRangeIDR(minPrice: number, maxPrice?: number): string {
  if (maxPrice === undefined || minPrice === maxPrice) {
    return formatIDR(minPrice);
  }
  return `${formatIDR(minPrice)} - ${formatIDR(maxPrice)}`;
}
