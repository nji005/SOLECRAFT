import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "@/server/auth";
import { db } from "@/server/db";
import { getUserAddresses } from "@/server/services/order.service";
import { AccountProfileClient } from "@/frontend/components/storefront/AccountProfileClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profil & Alamat",
  description: "Kelola profil akun SoleCraft dan alamat pengiriman tersimpan Anda.",
};

export default async function AccountProfilePage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/login?callbackUrl=/account");
  }

  const [userRecord, addresses] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, email: true, phone: true, emailVerified: true },
    }),
    getUserAddresses(session.user.id),
  ]);

  return (
    <AccountProfileClient
      initialProfile={{
        name: userRecord?.name ?? session.user.name,
        email: userRecord?.email ?? session.user.email,
        phone: userRecord?.phone ?? "",
        emailVerified: userRecord?.emailVerified ?? false,
      }}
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
    />
  );
}
