import type { Metadata } from "next";
import { getAdminNewsletterSubscribersList } from "@/server/services/admin-ops.service";
import { AdminNewsletterClient } from "@/frontend/components/admin/AdminNewsletterClient";

export const metadata: Metadata = {
  title: "Pelanggan Newsletter — Admin | SoleCraft",
};

export default async function AdminNewsletterPage() {
  const subscribers = await getAdminNewsletterSubscribersList();
  return <AdminNewsletterClient subscribers={subscribers} />;
}
