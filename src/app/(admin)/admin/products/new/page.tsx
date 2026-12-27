import type { Metadata } from "next";
import { getAdminFormOptions } from "@/server/services/admin.service";
import { AdminProductForm } from "@/frontend/components/admin/AdminProductForm";

export const metadata: Metadata = {
  title: "Add New Sneaker — Admin | SoleCraft",
};

export default async function AdminNewProductPage() {
  const { brands, categories } = await getAdminFormOptions();

  return (
    <AdminProductForm
      mode="create"
      brands={brands}
      categories={categories}
    />
  );
}
