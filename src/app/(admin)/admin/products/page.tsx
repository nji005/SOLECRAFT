import type { Metadata } from "next";
import { getAdminProductsList } from "@/server/services/admin.service";
import { AdminProductsTableClient } from "@/frontend/components/admin/AdminProductsTableClient";

export const metadata: Metadata = {
  title: "Products & Variants — Admin | SoleCraft",
};

interface AdminProductsPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function AdminProductsPage({
  searchParams,
}: AdminProductsPageProps) {
  const params = await searchParams;
  const query = params.q ?? "";
  const products = await getAdminProductsList(query);

  return (
    <AdminProductsTableClient
      initialProducts={products}
      initialQuery={query}
    />
  );
}
