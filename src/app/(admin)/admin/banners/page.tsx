import type { Metadata } from "next";
import { db } from "@/server/db";
import { getAdminBannersList } from "@/server/services/admin-ops.service";
import {
  AdminBannersClient,
  type BannerCtaLinkGroup,
} from "@/frontend/components/admin/AdminBannersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Homepage Banners — Admin | SoleCraft",
};

export default async function AdminBannersPage() {
  const [banners, brands, categories, products] = await Promise.all([
    getAdminBannersList(),
    db.brand.findMany({
      orderBy: { name: "asc" },
      select: { name: true, slug: true },
    }),
    db.category.findMany({
      orderBy: { name: "asc" },
      select: { name: true, slug: true },
    }),
    db.product.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { name: true, slug: true, sku: true },
      take: 50,
    }),
  ]);

  const ctaLinkGroups: BannerCtaLinkGroup[] = [
    {
      group: "Halaman & Koleksi Utama",
      options: [
        { label: "Semua Sneaker (/products)", value: "/products" },
        {
          label: "Rilisan Terbaru (/products?sort=newest)",
          value: "/products?sort=newest",
        },
        {
          label: "Produk Terlaris (/products?sort=bestseller)",
          value: "/products?sort=bestseller",
        },
        {
          label: "Steal Deal (/collections/steal-deal)",
          value: "/collections/steal-deal",
        },
        {
          label: "Sneaker Pria (/products?gender=MEN)",
          value: "/products?gender=MEN",
        },
        {
          label: "Sneaker Wanita (/products?gender=WOMEN)",
          value: "/products?gender=WOMEN",
        },
        {
          label: "Ready Stock (/products?availability=READY_STOCK)",
          value: "/products?availability=READY_STOCK",
        },
        {
          label: "Pre-Order (/products?availability=PRE_ORDER)",
          value: "/products?availability=PRE_ORDER",
        },
        {
          label: "Keaslian & Legit Check (/authenticity)",
          value: "/authenticity",
        },
        { label: "Size Guide (/size-guide)", value: "/size-guide" },
      ],
    },
    ...(brands.length > 0
      ? [
          {
            group: "Brand",
            options: brands.map((b) => ({
              label: `Brand: ${b.name}`,
              value: `/products?brand=${b.slug}`,
            })),
          },
        ]
      : []),
    ...(categories.length > 0
      ? [
          {
            group: "Kategori & Siluet",
            options: categories.map((c) => ({
              label: `Kategori: ${c.name}`,
              value: `/products?category=${c.slug}`,
            })),
          },
        ]
      : []),
    ...(products.length > 0
      ? [
          {
            group: "Produk Spesifik",
            options: products.map((p) => ({
              label: `${p.name} (${p.sku})`,
              value: `/products/${p.slug}`,
            })),
          },
        ]
      : []),
  ];

  return (
    <AdminBannersClient
      initialBanners={banners}
      ctaLinkGroups={ctaLinkGroups}
    />
  );
}
