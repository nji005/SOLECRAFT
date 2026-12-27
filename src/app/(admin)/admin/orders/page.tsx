import type { Metadata } from "next";
import { getAdminOrdersList } from "@/server/services/admin-ops.service";
import { AdminOrdersClient } from "@/frontend/components/admin/AdminOrdersClient";

export const metadata: Metadata = {
  title: "Orders & Fulfillment — Admin | SoleCraft",
};

interface AdminOrdersPageProps {
  searchParams: Promise<{ status?: string; q?: string }>;
}

export default async function AdminOrdersPage({
  searchParams,
}: AdminOrdersPageProps) {
  const params = await searchParams;
  const activeStatus = (params.status ?? "ALL").toUpperCase();
  const q = params.q ?? "";

  const { orders, countsByStatus } = await getAdminOrdersList({
    status: activeStatus === "ALL" ? undefined : activeStatus,
    q,
  });

  return (
    <AdminOrdersClient
      orders={orders}
      countsByStatus={countsByStatus}
      activeStatus={activeStatus}
      initialQuery={q}
    />
  );
}
