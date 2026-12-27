"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { signOut, useSession } from "@/frontend/lib/auth-client";
import {
  selectCartCount,
  useCartStore,
} from "@/frontend/stores/cart.store";
import { Button } from "@/frontend/components/ui/button";
import { Sheet } from "@/frontend/components/ui/sheet";
import { Separator } from "@/frontend/components/ui/separator";
import { cn } from "@/frontend/lib/utils";
import { LiveSearch } from "./LiveSearch";

const BRAND_DROPDOWN_LINKS = [
  { label: "Nike", href: "/products?brand=nike" },
  { label: "Air Jordan", href: "/products?brand=jordan" },
  { label: "Adidas", href: "/products?brand=adidas" },
  { label: "New Balance", href: "/products?brand=new-balance" },
  { label: "ASICS", href: "/products?brand=asics" },
  { label: "Puma", href: "/products?brand=puma" },
  { label: "Reebok", href: "/products?brand=reebok" },
];

const MEN_DROPDOWN_LINKS = [
  { label: "Semua Sneaker Pria", href: "/products?gender=MEN" },
  { label: "Air Jordan 1", href: "/products?gender=MEN&category=air-jordan-1" },
  { label: "Nike Dunk & AF1", href: "/products?gender=MEN&category=dunk" },
  { label: "Lari & Sportstyle", href: "/products?gender=MEN&category=990-2002r" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();

  const cartCount = useCartStore(selectCartCount);
  const openCart = useCartStore((s) => s.openCart);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = React.useState(false);
  const [openDropdown, setOpenDropdown] = React.useState<"brands" | "men" | null>(
    null
  );

  const accountMenuRef = React.useRef<HTMLDivElement>(null);
  const navDropdownRef = React.useRef<HTMLElement>(null);

  const user = session?.user;
  const isAdmin = (user as { role?: string } | undefined)?.role === "ADMIN";
  const isCatalogActive =
    pathname.startsWith("/products") || pathname.startsWith("/collections");

  React.useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;
      if (accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }
      if (navDropdownRef.current && !navDropdownRef.current.contains(target)) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  React.useEffect(() => {
    if (!mobileSearchOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileSearchOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileSearchOpen]);

  async function handleSignOut() {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background">
      <div className="mx-auto flex h-[56px] w-full items-center justify-between px-2 lg:h-auto lg:min-h-[72px] lg:max-w-[1520px] lg:gap-6 lg:px-10 xl:px-12">
        {/* Left: Mobile Hamburger (44x44) + Stitch Wordmark */}
        <div className="flex items-center gap-1 lg:gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu navigasi"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[4px] text-foreground transition-colors duration-150 hover:bg-background-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:hidden"
          >
            <Menu className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
          </button>

          <Link
            href="/"
            className="flex flex-col items-start rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span className="font-display text-[15px] font-bold tracking-widest uppercase leading-none text-foreground lg:text-[22px] lg:font-semibold lg:tracking-[0.1em]">
              SOLECRAFT
            </span>
            <span className="mt-1 text-[9px] font-semibold tracking-widest uppercase leading-none text-muted-foreground lg:text-[11px] lg:tracking-[0.14em] lg:text-text-muted">
              FOOTWEAR
            </span>
          </Link>
        </div>

        {/* Center Navigation Links (Desktop lg: unchanged) */}
        <nav
          ref={navDropdownRef}
          aria-label="Navigasi Utama"
          className="hidden items-center gap-7 lg:flex xl:gap-8"
        >
          <Link
            href="/"
            className={cn(
              "py-2 text-[15px] leading-[1.6] transition-colors duration-150",
              pathname === "/"
                ? "border-b-2 border-primary font-semibold text-foreground"
                : "font-normal text-muted-foreground hover:text-foreground"
            )}
          >
            Beranda
          </Link>

          {/* Brands Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((prev) => (prev === "brands" ? null : "brands"))
              }
              aria-expanded={openDropdown === "brands"}
              className={cn(
                "inline-flex items-center gap-1 py-2 text-[15px] leading-[1.6] transition-colors duration-150",
                isCatalogActive
                  ? "border-b-2 border-primary font-semibold text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span>Brands</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 stroke-[1.5] transition-transform duration-150",
                  openDropdown === "brands" && "rotate-180"
                )}
                aria-hidden="true"
              />
            </button>

            {openDropdown === "brands" && (
              <div className="absolute top-full left-0 mt-2 w-48 rounded-[6px] border border-border bg-background p-1.5">
                {BRAND_DROPDOWN_LINKS.map((brand) => (
                  <Link
                    key={brand.href}
                    href={brand.href}
                    onClick={() => setOpenDropdown(null)}
                    className="block rounded-[4px] px-3 py-2 text-sm text-foreground transition-colors hover:bg-background-alt hover:text-primary"
                  >
                    {brand.label}
                  </Link>
                ))}
                <Separator className="my-1" />
                <Link
                  href="/products"
                  onClick={() => setOpenDropdown(null)}
                  className="block rounded-[4px] px-3 py-2 text-xs font-semibold text-primary hover:bg-background-alt"
                >
                  Semua Sneaker →
                </Link>
              </div>
            )}
          </div>

          {/* Men Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((prev) => (prev === "men" ? null : "men"))
              }
              aria-expanded={openDropdown === "men"}
              className="inline-flex items-center gap-1 py-2 text-[15px] leading-[1.6] text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              <span>Pria</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 stroke-[1.5] transition-transform duration-150",
                  openDropdown === "men" && "rotate-180"
                )}
                aria-hidden="true"
              />
            </button>

            {openDropdown === "men" && (
              <div className="absolute top-full left-0 mt-2 w-52 rounded-[6px] border border-border bg-background p-1.5">
                {MEN_DROPDOWN_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpenDropdown(null)}
                    className="block rounded-[4px] px-3 py-2 text-sm text-foreground transition-colors hover:bg-background-alt hover:text-primary"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/products?gender=WOMEN"
            className="py-2 text-[15px] leading-[1.6] text-muted-foreground transition-colors duration-150 hover:text-foreground"
          >
            Wanita
          </Link>

          <Link
            href="/products?sort=newest"
            className="py-2 text-[15px] leading-[1.6] text-muted-foreground transition-colors duration-150 hover:text-foreground"
          >
            Terbaru
          </Link>

          <Link
            href="/collections/steal-deal"
            className="py-2 text-[15px] leading-[1.6] text-muted-foreground transition-colors duration-150 hover:text-foreground"
          >
            Steal Deal
          </Link>
        </nav>

        {/* Right Utility Actions: Mobile = exact 3 icons (Search, Wishlist, Bag @ 44x44) | Desktop = Inline Search + Account + Wishlist + Bag */}
        <div className="flex items-center lg:gap-2">
          <div className="hidden w-56 lg:block">
            <LiveSearch />
          </div>

          {/* Mobile Search Trigger (opens modal overlay on tap only) */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen(true)}
            aria-label="Cari sneaker"
            aria-expanded={mobileSearchOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-background-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:hidden"
          >
            <Search className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
          </button>

          {/* Desktop Account Menu (hidden on < lg, accessible via Drawer on mobile) */}
          <div ref={accountMenuRef} className="relative hidden lg:block">
            {isSessionPending ? (
              <div className="h-10 w-10 animate-pulse rounded-full bg-surface" />
            ) : user ? (
              <>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  aria-label="Akun Saya"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background-alt text-xs font-semibold text-foreground transition-colors hover:border-primary"
                >
                  {user.name?.charAt(0).toUpperCase() || "U"}
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-[6px] border border-border bg-background p-2">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                      {isAdmin && (
                        <span className="mt-1.5 inline-block rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold tracking-wider text-primary uppercase">
                          ADMIN
                        </span>
                      )}
                    </div>
                    <Separator className="my-1.5" />
                    <Link
                      href="/account/orders"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[4px] px-3 py-2 text-sm text-foreground transition-colors hover:bg-background-alt"
                    >
                      <User
                        className="h-4 w-4 stroke-[1.5] text-muted-foreground"
                        aria-hidden="true"
                      />
                      Akun Saya &amp; Pesanan
                    </Link>
                    <Link
                      href="/account/wishlist"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[4px] px-3 py-2 text-sm text-foreground transition-colors hover:bg-background-alt"
                    >
                      <Heart
                        className="h-4 w-4 stroke-[1.5] text-muted-foreground"
                        aria-hidden="true"
                      />
                      Wishlist Tersimpan
                    </Link>
                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-[4px] px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-background-alt"
                      >
                        <LayoutDashboard
                          className="h-4 w-4 stroke-[1.5]"
                          aria-hidden="true"
                        />
                        Dashboard Admin
                      </Link>
                    )}
                    <Separator className="my-1.5" />
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-[4px] px-3 py-2 text-left text-sm text-destructive transition-colors hover:bg-badge-deal-bg"
                    >
                      <LogOut className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                      Keluar
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Link
                href="/login"
                aria-label="Masuk"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-surface"
              >
                <User className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
              </Link>
            )}
          </div>

          <Link
            href="/account/wishlist"
            aria-label="Wishlist"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-background-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:h-10 lg:w-10 lg:hover:bg-surface"
          >
            <Heart className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={openCart}
            aria-label={`Tas belanja dengan ${mounted ? cartCount : 0} item`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-background-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:h-10 lg:w-10 lg:hover:bg-surface"
          >
            <ShoppingBag className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
            <span
              aria-live="polite"
              className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground tabular-nums lg:top-1 lg:right-1"
            >
              {mounted ? (cartCount > 99 ? "99+" : cartCount) : 0}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Search Overlay Modal (rendered ONLY when triggered by Search icon) */}
      {mobileSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-search-modal-title"
          className="fixed inset-0 z-50 flex items-start justify-center bg-foreground/60 p-4 pt-16 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMobileSearchOpen(false);
            }
          }}
        >
          <div className="flex w-full max-w-[380px] flex-col gap-3 rounded-[8px] border border-border bg-background p-4">
            <div className="flex items-center justify-between">
              <h2
                id="mobile-search-modal-title"
                className="font-display text-sm font-semibold text-foreground"
              >
                Cari Sneaker
              </h2>
              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                aria-label="Tutup pencarian"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-background-alt"
              >
                <X className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
              </button>
            </div>
            <LiveSearch
              autoFocus
              onNavigate={() => setMobileSearchOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Mobile Slide-Over Navigation Drawer */}
      <Sheet
        open={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
        side="left"
        title="SOLECRAFT"
        description="Butik Kurasi Sneaker Autentik Multi-Brand"
      >
        <div className="flex flex-1 flex-col justify-between overflow-y-auto px-5 py-5">
          <div className="space-y-5">
            {/* Primary Storefront Links */}
            <div>
              <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-widest text-text-muted uppercase">
                Belanja
              </p>
              <nav aria-label="Menu Belanja Mobile" className="flex flex-col space-y-0.5">
                {[
                  { label: "Beranda", href: "/" },
                  { label: "Semua Sneaker", href: "/products" },
                  { label: "Ready Stock", href: "/products?availability=READY_STOCK" },
                  { label: "Pre-Order", href: "/products?availability=PRE_ORDER" },
                  { label: "Steal Deal", href: "/collections/steal-deal" },
                  { label: "Pria", href: "/products?gender=MEN" },
                  { label: "Wanita", href: "/products?gender=WOMEN" },
                  { label: "Terbaru", href: "/products?sort=newest" },
                ].map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex min-h-[44px] items-center rounded-[4px] px-3 text-[14px] font-medium transition-colors hover:bg-background-alt",
                      link.label === "Steal Deal"
                        ? "font-semibold text-destructive"
                        : "text-foreground"
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>

            <Separator />

            {/* Brand Quick Links */}
            <div>
              <p className="px-3 pb-2 text-[11px] font-semibold tracking-widest text-text-muted uppercase">
                Brand Populer
              </p>
              <div className="flex flex-wrap gap-2 px-3">
                {BRAND_DROPDOWN_LINKS.map((brand) => (
                  <Link
                    key={brand.href}
                    href={brand.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-[36px] items-center rounded-full border border-border bg-surface px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    {brand.label}
                  </Link>
                ))}
              </div>
            </div>

            <Separator />

            {/* Help & Info Links */}
            <div>
              <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-widest text-text-muted uppercase">
                Bantuan
              </p>
              <div className="flex flex-col space-y-0.5">
                {[
                  { label: "Panduan Ukuran (Size Guide)", href: "/size-guide" },
                  { label: "Keaslian & Legit Check", href: "/authenticity" },
                  { label: "FAQ", href: "/faq" },
                  { label: "Syarat & Ketentuan", href: "/terms" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-[4px] px-3 text-sm text-muted-foreground transition-colors hover:bg-background-alt hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Account / Auth Footer in Drawer */}
          <div className="mt-6 border-t border-border pt-5">
            {user ? (
              <div className="space-y-3">
                <div className="px-1">
                  <p className="text-sm font-semibold text-foreground">
                    {user.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/account/orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-border bg-background text-sm font-medium text-foreground hover:bg-background-alt"
                  >
                    Akun Saya
                  </Link>
                  {isAdmin ? (
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-primary text-sm font-medium text-primary-foreground"
                    >
                      Dashboard Admin
                    </Link>
                  ) : (
                    <Button
                      variant="outline"
                      className="min-h-[44px]"
                      onClick={handleSignOut}
                    >
                      Keluar
                    </Button>
                  )}
                </div>
                {isAdmin && (
                  <Button
                    variant="ghost"
                    className="min-h-[44px] w-full text-destructive"
                    onClick={handleSignOut}
                  >
                    Keluar
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-primary text-xs font-semibold tracking-wider text-primary-foreground uppercase hover:bg-primary-hover"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-border bg-background text-xs font-semibold tracking-wider text-foreground uppercase hover:border-primary"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      </Sheet>
    </header>
  );
}
