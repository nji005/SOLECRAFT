import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { CartDrawer } from "@/frontend/components/storefront/CartDrawer";

export default function CheckoutLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Distraction-Free Stitch Checkout Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background">
        <div className="mx-auto grid min-h-[72px] w-full max-w-[1520px] grid-cols-3 items-center px-6 lg:px-10 xl:px-12">
          <div className="flex items-center justify-start">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-[4px] py-1 text-[14px] text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <ArrowLeft className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
              <span className="hidden sm:inline">Kembali ke Katalog</span>
              <span className="sm:hidden">Kembali</span>
            </Link>
          </div>

          <div className="flex justify-center">
            <Link
              href="/"
              className="flex flex-col items-center rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span className="font-display text-[20px] font-semibold tracking-[0.1em] leading-none text-foreground sm:text-[22px]">
                SOLECRAFT
              </span>
              <span className="mt-1 text-[10px] font-semibold tracking-[0.14em] leading-none text-muted-foreground uppercase sm:text-[11px]">
                FOOTWEAR
              </span>
            </Link>
          </div>

          <div className="flex items-center justify-end gap-2 text-muted-foreground">
            <Lock
              className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
              aria-hidden="true"
            />
            <span className="hidden text-sm font-medium sm:inline">
              Pembayaran Terenkripsi Midtrans
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>
      <CartDrawer />
    </div>
  );
}
