import type { Metadata } from "next";
import { getAdminReturnRequestsList } from "@/server/services/admin-ops.service";
import { AdminReturnsClient } from "@/frontend/components/admin/AdminReturnsClient";

export const metadata: Metadata = {
  title: "Tukar Ukuran & Retur — Admin | SoleCraft",
};

export default async function AdminReturnsPage() {
  const requests = await getAdminReturnRequestsList();
  return <AdminReturnsClient initialRequests={requests} />;
}
