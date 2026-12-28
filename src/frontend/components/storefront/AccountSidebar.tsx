"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, LogOut, Package, User } from "lucide-react";
import { signOut } from "@/frontend/lib/auth-client";
import { cn } from "@/frontend/lib/utils";

interface AccountSidebarProps {
  userName: string;
  userEmail: string;
  userRole: string;
  emailVerified?: boolean;
  wishlistCount: number;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AccountSidebar({
  userName,
  userEmail,
  userRole,
  emailVerified = false,
  wishlistCount,
}: AccountSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const isProfile = pathname === "/account";
  const isOrders = pathname.startsWith("/account/orders");
  const isWishlist = pathname.startsWith("/account/wishlist");

  async function handleSignOut() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      {/* Mobile Compact Account Header & Horizontal Scrollable Pills (< lg) */}
      <section
        aria-label="Profil Akun"
        className="w-full border-b border-border bg-background px-4 py-4 lg:hidden"
      >
        <nav aria-label="Breadcrumb" className="text-[11px] text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-primary">
            Beranda
          </Link>
          <span className="mx-1.5" aria-hidden="true">
            /
          </span>
          <span className="font-medium text-foreground">Akun Saya</span>
        </nav>

        {/* Compact Profile Row */}
        <div className="mt-2.5 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-[#EBE6DF] font-display text-xs font-bold text-foreground">
            {getInitials(userName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-base font-bold leading-tight text-foreground">
                {userName}
              </h1>
              {userRole === "ADMIN" ? (
                <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold leading-none text-foreground">
                  Admin Butik
                </span>
              ) : emailVerified ? (
                <span className="rounded-full border border-badge-ready-border bg-badge-ready-bg px-2 py-0.5 text-[10px] font-semibold leading-none text-badge-ready-fg">
                  Terverifikasi
                </span>
              ) : (
                <span className="rounded-full border border-badge-po-border bg-badge-po-bg px-2 py-0.5 text-[10px] font-semibold leading-none text-badge-po-fg">
                  Belum Verifikasi
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {userEmail}
            </p>
          </div>
        </div>

        {/* Horizontal Scrollable Account Navigation Pills (min-h-[44px]) */}
        <nav
          aria-label="Navigasi akun"
          className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto"
        >
          <Link
            href="/account"
            aria-current={isProfile ? "page" : undefined}
            className={cn(
              "inline-flex min-h-[44px] shrink-0 items-center rounded-full px-3.5 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isProfile
                ? "bg-primary font-semibold text-primary-foreground"
                : "border border-border bg-background font-medium text-foreground hover:border-primary"
            )}
          >
            Profil &amp; Alamat
          </Link>

          <Link
            href="/account/orders"
            aria-current={isOrders ? "page" : undefined}
            className={cn(
              "inline-flex min-h-[44px] shrink-0 items-center rounded-full px-3.5 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isOrders
                ? "bg-primary font-semibold text-primary-foreground"
                : "border border-border bg-background font-medium text-foreground hover:border-primary"
            )}
          >
            Pesanan Saya
          </Link>

          <Link
            href="/account/wishlist"
            aria-current={isWishlist ? "page" : undefined}
            className={cn(
              "inline-flex min-h-[44px] shrink-0 items-center rounded-full px-3.5 text-xs tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isWishlist
                ? "bg-primary font-semibold text-primary-foreground"
                : "border border-border bg-background font-medium text-foreground hover:border-primary"
            )}
          >
            Wishlist ({wishlistCount})
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-full border border-badge-deal-border bg-background px-3.5 text-xs font-medium text-destructive transition-colors duration-150 hover:bg-badge-deal-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Keluar
          </button>
        </nav>
      </section>

      {/* Desktop Account Sidebar (lg: preserved intact) */}
      <aside className="hidden w-[240px] shrink-0 flex-col gap-6 border-r border-border pr-6 lg:flex">
        {/* User Mini Header */}
        <div className="flex items-center gap-4 border-b border-border pb-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface font-display text-sm font-semibold text-foreground">
            {getInitials(userName)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-snug text-foreground">
              {userName}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {userRole === "ADMIN"
                ? "Admin Butik"
                : emailVerified
                  ? "Anggota Terverifikasi"
                  : "Anggota SoleCraft"}
            </p>
          </div>
        </div>

        {/* Account Nav Links */}
        <nav aria-label="Navigasi akun" className="flex flex-col gap-1">
          <Link
            href="/account"
            aria-current={isProfile ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-[4px] px-4 py-2.5 text-sm transition-colors duration-150",
              isProfile
                ? "border-l-2 border-primary bg-background-alt font-semibold text-foreground"
                : "text-muted-foreground hover:bg-background-alt hover:text-foreground"
            )}
          >
            <User
              className={cn(
                "h-4 w-4 shrink-0 stroke-[1.5]",
                isProfile && "text-primary"
              )}
              aria-hidden="true"
            />
            <span>Profil &amp; Alamat</span>
          </Link>

          <Link
            href="/account/orders"
            aria-current={isOrders ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-[4px] px-4 py-2.5 text-sm transition-colors duration-150",
              isOrders
                ? "border-l-2 border-primary bg-background-alt font-semibold text-foreground"
                : "text-muted-foreground hover:bg-background-alt hover:text-foreground"
            )}
          >
            <Package
              className={cn(
                "h-4 w-4 shrink-0 stroke-[1.5]",
                isOrders && "text-primary"
              )}
              aria-hidden="true"
            />
            <span>Pesanan Saya</span>
          </Link>

          <Link
            href="/account/wishlist"
            aria-current={isWishlist ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-[4px] px-4 py-2.5 text-sm transition-colors duration-150",
              isWishlist
                ? "border-l-2 border-primary bg-background-alt font-semibold text-foreground"
                : "text-muted-foreground hover:bg-background-alt hover:text-foreground"
            )}
          >
            <Heart
              className={cn(
                "h-4 w-4 shrink-0 stroke-[1.5]",
                isWishlist && "text-primary"
              )}
              aria-hidden="true"
            />
            <span className="tabular-nums">Wishlist ({wishlistCount})</span>
          </Link>

          <div className="mt-4 border-t border-border pt-4">
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2.5 rounded-[4px] px-4 py-2.5 text-left text-sm text-muted-foreground transition-colors duration-150 hover:bg-background-alt hover:text-destructive"
            >
              <LogOut
                className="h-4 w-4 shrink-0 stroke-[1.5]"
                aria-hidden="true"
              />
              <span>Keluar</span>
            </button>
          </div>
        </nav>
      </aside>
    </>
  );
}
