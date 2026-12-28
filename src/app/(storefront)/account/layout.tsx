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
  const emailVerified = Boolean(
    (session.user as { emailVerified?: boolean }).emailVerified
  );

  return (
    <div className="min-h-[70vh] bg-background-alt lg:bg-background">
      <div className="mx-auto w-full max-w-[1520px] lg:px-10 lg:py-8 xl:px-12">
        {/* Desktop Page Header (lg: preserved intact) */}
        <div className="mb-8 hidden border-b border-border pb-6 lg:block">
          <nav aria-label="Breadcrumb" className="mb-2">
            <ol className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <li>
                <Link
                  href="/"
                  className="transition-colors hover:text-foreground"
                >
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

        {/* Mobile Compact Profile + Pills (top) / Desktop 2-Column Account Shell */}
        <div className="flex flex-col items-start lg:flex-row lg:gap-8">
          <AccountSidebar
            userName={session.user.name}
            userEmail={session.user.email}
            userRole={userRole}
            emailVerified={emailVerified}
            wishlistCount={wishlistCount}
          />
          <div className="w-full min-w-0 flex-1 px-4 py-4 lg:p-0">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
