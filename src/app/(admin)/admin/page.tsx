import type { Metadata } from "next";
import { getAdminDashboardMetrics } from "@/server/services/admin.service";
import { AdminDashboardClient } from "@/frontend/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

interface AdminOverviewPageProps {
  searchParams: Promise<{ days?: string }>;
}

export default async function AdminOverviewPage({
  searchParams,
}: AdminOverviewPageProps) {
  const params = await searchParams;
  const parsedDays = Number.parseInt(params.days ?? "30", 10);
  const selectedDays = [7, 30, 90].includes(parsedDays) ? parsedDays : 30;

  const metrics = await getAdminDashboardMetrics(selectedDays);

  return (
    <AdminDashboardClient metrics={metrics} selectedDays={selectedDays} />
  );
}
