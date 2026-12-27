import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "@/server/auth";
import { getUserWishlistCount } from "@/server/services/order.service";
import { AccountSidebar } from "@/frontend/components/storefront/AccountSidebar";

export const dynamic = "force-dynamic";

export default async function AccountLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/login?callbackUrl=/account/orders");
  }

  const wishlistCount = await getUserWishlistCount(session.user.id);
  const userRole =
    (session.user as { role?: string }).role ?? "CUSTOMER";

  return (
    <div className="mx-auto w-full max-w-[1520px] px-6 py-8 lg:px-10 xl:px-12">
      {/* Page Header */}
      <div className="mb-8 border-b border-border pb-6">
        <nav aria-label="Breadcrumb" className="mb-2">
          <ol className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <li>
              <Link href="/" className="transition-colors hover:text-foreground">
                Beranda
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/account"
                className="transition-colors hover:text-foreground"
              >
                Akun Saya
              </Link>
            </li>
          </ol>
        </nav>
        <div>
          <h1 className="font-display text-[30px] font-bold leading-[1.2] tracking-[-0.015em] text-foreground">
            Akun Saya
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Masuk sebagai {session.user.email}
          </p>
        </div>
      </div>

      {/* 2-Column Account Shell */}
      <div className="flex flex-col items-start gap-8 lg:flex-row">
        <AccountSidebar
          userName={session.user.name}
          userRole={userRole}
          wishlistCount={wishlistCount}
        />
        <div className="w-full min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
