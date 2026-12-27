import type { Metadata } from "next";
import { getAdminCategoriesList } from "@/server/services/admin-ops.service";
import { AdminCategoriesClient } from "@/frontend/components/admin/AdminCategoriesClient";

export const metadata: Metadata = {
  title: "Categories & Silhouettes — Admin | SoleCraft",
};

export default async function AdminCategoriesPage() {
  const categories = await getAdminCategoriesList();
  return <AdminCategoriesClient initialCategories={categories} />;
}
