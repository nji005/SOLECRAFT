import type { Metadata } from "next";
import { getAdminBrandsList } from "@/server/services/admin-ops.service";
import { AdminBrandsClient } from "@/frontend/components/admin/AdminBrandsClient";

export const metadata: Metadata = {
  title: "Brands & Size Guides — Admin | SoleCraft",
};

export default async function AdminBrandsPage() {
  const brands = await getAdminBrandsList();
  return <AdminBrandsClient initialBrands={brands} />;
}
