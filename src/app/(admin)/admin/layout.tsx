import { redirect } from "next/navigation";
import { getServerSession } from "@/server/auth";
import { getAdminSidebarCounts } from "@/server/services/admin.service";
import { AdminSidebar } from "@/frontend/components/admin/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login?callbackUrl=/admin");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/");
  }

  const { actionableOrdersCount } = await getAdminSidebarCounts();

  return (
    <div className="flex min-h-screen flex-col bg-background-alt text-foreground lg:flex-row">
      <AdminSidebar
        userName={session.user.name}
        userEmail={session.user.email}
        actionableOrdersCount={actionableOrdersCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
