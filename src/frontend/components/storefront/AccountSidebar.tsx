"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, LogOut, Package, User } from "lucide-react";
import { signOut } from "@/frontend/lib/auth-client";
import { cn } from "@/frontend/lib/utils";

interface AccountSidebarProps {
  userName: string;
  userRole: string;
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
  userRole,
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
    <aside className="flex w-full shrink-0 flex-col gap-6 border-b border-border pb-6 lg:w-[240px] lg:border-r lg:border-b-0 lg:pr-6 lg:pb-0">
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
            {userRole === "ADMIN" ? "Admin Butik" : "Anggota Terverifikasi"}
          </p>
        </div>
      </div>

      {/* Account Nav Links */}
      <nav
        aria-label="Navigasi akun"
        className="flex flex-row gap-1 overflow-x-auto lg:flex-col"
      >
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

        <div className="hidden border-t border-border pt-4 mt-4 lg:block">
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2.5 rounded-[4px] px-4 py-2.5 text-left text-sm text-muted-foreground transition-colors duration-150 hover:bg-background-alt hover:text-destructive"
          >
            <LogOut className="h-4 w-4 shrink-0 stroke-[1.5]" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </nav>
    </aside>
  );
}
