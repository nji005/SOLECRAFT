"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";

export function CheckoutHeader() {
  const pathname = usePathname();
  const isPaymentRoute = pathname?.startsWith("/payment") ?? false;

  const mobileBackHref = isPaymentRoute ? "/account/orders" : "/products";
  const mobileBackLabel = isPaymentRoute
    ? "Kembali ke daftar pesanan"
    : "Kembali ke katalog";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background">
      {/* Mobile Distraction-Free 56px Single-Row Header (< lg) */}
      <div className="flex h-[56px] w-full items-center justify-between px-4 lg:hidden">
        <Link
          href={mobileBackHref}
          aria-label={mobileBackLabel}
          className="-ml-2 inline-flex h-11 w-11 items-center justify-center rounded-[4px] text-foreground transition-colors duration-150 hover:bg-background-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
        </Link>

        <Link
          href="/"
          className="rounded-[4px] px-1 py-1 font-display text-[15px] font-bold tracking-[0.14em] leading-none text-foreground uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          SOLECRAFT
        </Link>

        {isPaymentRoute ? (
          <div className="inline-flex items-center gap-1 text-muted-foreground">
            <Lock className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
            <span className="text-[11px] font-medium leading-none">
              Midtrans Core
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1 text-badge-ready-fg">
            <Lock className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
            <span className="text-[11px] font-semibold leading-none">
              Checkout Aman
            </span>
          </div>
        )}
      </div>

      {/* Desktop Distraction-Free Header (lg: preserved intact) */}
      <div className="mx-auto hidden min-h-[72px] w-full max-w-[1520px] grid-cols-3 items-center px-6 lg:grid lg:px-10 xl:px-12">
        <div className="flex items-center justify-start">
          <Link
            href={isPaymentRoute ? "/account/orders" : "/products"}
            className="inline-flex items-center gap-2 rounded-[4px] py-1 text-[14px] text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            <span>
              {isPaymentRoute ? "Kembali ke Pesanan" : "Kembali ke Katalog"}
            </span>
          </Link>
        </div>

        <div className="flex justify-center">
          <Link
            href="/"
            className="flex flex-col items-center rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span className="font-display text-[22px] font-semibold tracking-[0.1em] leading-none text-foreground">
              SOLECRAFT
            </span>
            <span className="mt-1 text-[11px] font-semibold tracking-[0.14em] leading-none text-muted-foreground uppercase">
              FOOTWEAR
            </span>
          </Link>
        </div>

        <div className="flex items-center justify-end gap-2 text-muted-foreground">
          <Lock
            className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
            aria-hidden="true"
          />
          <span className="text-sm font-medium">
            Pembayaran Terenkripsi Midtrans
          </span>
        </div>
      </div>
    </header>
  );
}
