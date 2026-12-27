import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAdminOrderById } from "@/server/services/admin-ops.service";
import { AdminOrderDetailClient } from "@/frontend/components/admin/AdminOrderDetailClient";

export const metadata: Metadata = {
  title: "Order Detail — Admin | SoleCraft",
};

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminOrderDetailPage({
  params,
}: AdminOrderDetailPageProps) {
  const { id } = await params;
  const order = await getAdminOrderById(id);

  if (!order) {
    notFound();
  }

  return <AdminOrderDetailClient order={order} />;
}
