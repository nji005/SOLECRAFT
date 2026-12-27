import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAdminProductForEdit } from "@/server/services/admin.service";
import { AdminProductForm } from "@/frontend/components/admin/AdminProductForm";

export const metadata: Metadata = {
  title: "Edit Sneaker — Admin | SoleCraft",
};

interface AdminEditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditProductPage({
  params,
}: AdminEditProductPageProps) {
  const { id } = await params;
  const data = await getAdminProductForEdit(id);

  if (!data) {
    notFound();
  }

  return (
    <AdminProductForm
      mode="edit"
      initialProduct={data.product}
      brands={data.brands}
      categories={data.categories}
    />
  );
}
