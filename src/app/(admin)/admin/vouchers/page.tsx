import type { Metadata } from "next";
import { getAdminVouchersList } from "@/server/services/admin-ops.service";
import { AdminVouchersClient } from "@/frontend/components/admin/AdminVouchersClient";

export const metadata: Metadata = {
  title: "Promo Vouchers — Admin | SoleCraft",
};

export default async function AdminVouchersPage() {
  const vouchers = await getAdminVouchersList();
  return <AdminVouchersClient initialVouchers={vouchers} />;
}
