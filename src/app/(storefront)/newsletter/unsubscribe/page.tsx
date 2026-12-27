import type { Metadata } from "next";
import { NewsletterUnsubscribeClient } from "@/frontend/components/storefront/NewsletterUnsubscribeClient";

export const metadata: Metadata = {
  title: "Berhenti Berlangganan Newsletter",
  description: "Kelola preferensi email newsletter SoleCraft Footwear.",
};

interface UnsubscribePageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function NewsletterUnsubscribePage({
  searchParams,
}: UnsubscribePageProps) {
  const params = await searchParams;
  return <NewsletterUnsubscribeClient token={params.token ?? ""} />;
}
