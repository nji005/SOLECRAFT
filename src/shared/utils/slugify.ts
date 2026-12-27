/**
 * Converts a string into a clean URL-safe slug.
 * Example: "Air Jordan 1 Retro High OG 'Chicago'" -> "air-jordan-1-retro-high-og-chicago"
 */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/['"`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}
