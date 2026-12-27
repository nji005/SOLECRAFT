"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  RefreshCw,
  Ruler,
  ShoppingBag,
  Ticket,
} from "lucide-react";
import { signOut } from "@/frontend/lib/auth-client";
import { Sheet } from "@/frontend/components/ui/sheet";
import { cn } from "@/frontend/lib/utils";

interface AdminSidebarProps {
  userName: string;
  userEmail: string;
  actionableOrdersCount: number;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminSidebar({
  userName,
  userEmail,
  actionableOrdersCount,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  function isActiveLink(href: string): boolean {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const navGroups = [
    {
      title: "Overview",
      items: [
        { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
      ],
    },
    {
      title: "Catalog",
      items: [
        {
          label: "Products & Variants",
          href: "/admin/products",
          icon: Package,
        },
        {
          label: "Brands & Size Guides",
          href: "/admin/brands",
          icon: Ruler,
        },
        {
          label: "Categories",
          href: "/admin/categories",
          icon: Layers,
        },
      ],
    },
    {
      title: "Commerce",
      items: [
        {
          label: "Orders",
          href: "/admin/orders",
          icon: ShoppingBag,
          badge: actionableOrdersCount,
        },
        {
          label: "Returns & Exchange",
          href: "/admin/returns",
          icon: RefreshCw,
        },
        {
          label: "Vouchers",
          href: "/admin/vouchers",
          icon: Ticket,
        },
        {
          label: "Homepage Banners",
          href: "/admin/banners",
          icon: ImageIcon,
        },
        {
          label: "Newsletter",
          href: "/admin/newsletter",
          icon: Mail,
        },
      ],
    },
  ];

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-background">
      <div className="flex flex-col gap-7 overflow-y-auto p-6">
        {/* Top Brand Lockup */}
        <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
          <Link
            href="/"
            className="flex flex-col items-start rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="font-display text-lg font-bold tracking-[0.12em] leading-none text-foreground">
              SOLECRAFT
            </span>
            <span className="mt-1 text-[10px] font-semibold tracking-[0.16em] leading-none text-muted-foreground uppercase">
              FOOTWEAR
            </span>
          </Link>
          <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-[10px] font-semibold tracking-wider leading-none text-foreground uppercase">
            ADMIN
          </span>
        </div>

        {/* Grouped Navigation Links */}
        <nav aria-label="Admin navigation" className="flex flex-col gap-6">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="mb-1.5 px-2 text-[11px] font-semibold tracking-[0.12em] text-text-muted uppercase">
                {group.title}
              </p>
              <ul className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActiveLink(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-[4px] px-2.5 py-2 text-sm transition-colors duration-150",
                          active
                            ? "border-l-2 border-primary bg-background-alt font-semibold text-foreground"
                            : "text-muted-foreground hover:bg-background-alt hover:text-foreground"
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0 stroke-[1.5]",
                              active && "text-primary"
                            )}
                            aria-hidden="true"
                          />
                          <span>{item.label}</span>
                        </span>
                        {"badge" in item &&
                          typeof item.badge === "number" &&
                          item.badge > 0 && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground tabular-nums">
                              {item.badge}
                            </span>
                          )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Utility */}
      <div className="flex flex-col gap-4 border-t border-border p-6">
        <Link
          href="/"
          className="inline-flex items-center justify-between rounded-[4px] border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-background-alt"
        >
          <span>View Storefront</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 stroke-[1.5] text-muted-foreground"
            aria-hidden="true"
          />
        </Link>

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-xs font-semibold text-foreground">
              {getInitials(userName)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">
                {userName} · Admin
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {userEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-badge-deal-bg hover:text-destructive"
          >
            <LogOut className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar (248px matching Stitch) */}
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-border bg-background lg:block">
        {sidebarBody}
      </aside>

      {/* Mobile Top Bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background px-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open admin menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-border text-foreground"
          >
            <Menu className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
          </button>
          <span className="font-display text-sm font-bold tracking-[0.12em]">
            SOLECRAFT
          </span>
          <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold">
            ADMIN
          </span>
        </div>
        <Link
          href="/"
          className="text-xs font-medium text-primary underline underline-offset-4"
        >
          Storefront ↗
        </Link>
      </div>

      {/* Mobile Navigation Drawer */}
      <Sheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        side="left"
        title="SoleCraft Admin"
      >
        <div className="flex-1 overflow-y-auto">{sidebarBody}</div>
      </Sheet>
    </>
  );
}
