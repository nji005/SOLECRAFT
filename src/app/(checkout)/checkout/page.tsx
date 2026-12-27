import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "@/server/auth";
import { getUserAddresses } from "@/server/services/order.service";
import { CheckoutClient } from "@/frontend/components/storefront/CheckoutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Complete your 100% authentic sneaker order securely with Midtrans Snap.",
};

export default async function CheckoutPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/login?callbackUrl=/checkout");
  }

  const addresses = await getUserAddresses(session.user.id);

  return (
    <CheckoutClient
      initialAddresses={addresses.map((a) => ({
        id: a.id,
        label: a.label,
        recipientName: a.recipientName,
        phone: a.phone,
        streetAddress: a.streetAddress,
        city: a.city,
        province: a.province,
        postalCode: a.postalCode,
        notes: a.notes,
        isDefault: a.isDefault,
      }))}
      userName={session.user.name}
    />
  );
}
