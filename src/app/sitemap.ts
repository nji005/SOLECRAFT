import type { MetadataRoute } from "next";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

const BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
  "http://localhost:3000";

const STATIC_ROUTES = [
  "",
  "/products",
  "/collections/steal-deal",
  "/collections/best-sellers",
  "/collections/new-arrivals",
  "/collections/ready-stock",
  "/collections/pre-order",
  "/collections/featured",
  "/size-guide",
  "/authenticity",
  "/faq",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === "" || route === "/products" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : route === "/products" ? 0.9 : 0.7,
  }));

  try {
    const [products, brands] = await Promise.all([
      db.product.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
      }),
      db.brand.findMany({
        select: { slug: true, updatedAt: true },
      }),
    ]);

    const productEntries: MetadataRoute.Sitemap = products.map((p) => ({
      url: `${BASE_URL}/products/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "daily",
      priority: 0.85,
    }));

    const brandCollectionEntries: MetadataRoute.Sitemap = brands.map((b) => ({
      url: `${BASE_URL}/collections/${b.slug}`,
      lastModified: b.updatedAt,
      changeFrequency: "weekly",
      priority: 0.75,
    }));

    return [...staticEntries, ...productEntries, ...brandCollectionEntries];
  } catch {
    return staticEntries;
  }
}
