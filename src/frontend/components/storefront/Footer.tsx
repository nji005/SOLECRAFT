import Link from "next/link";
import { HelpCircle, Mail, Ruler, ShieldCheck } from "lucide-react";

const PAYMENT_METHODS = [
  "QRIS",
  "GoPay",
  "BCA VA",
  "Mandiri VA",
  "BNI VA",
  "BRI VA",
  "Permata VA",
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-border bg-background text-foreground lg:bg-background-alt">
      {/* Compact Mobile Footer (< lg, Stitch Mobile Spec) */}
      <div className="flex flex-col gap-5 px-4 py-7 lg:hidden">
        <div>
          <Link
            href="/"
            className="block font-display text-[15px] font-bold tracking-widest leading-none text-foreground"
          >
            SOLECRAFT
          </Link>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            Butik kurasi sneaker autentik multi-brand di Indonesia.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <h3 className="mb-2 text-[11px] font-semibold tracking-widest text-foreground uppercase">
              Belanja
            </h3>
            <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
              <li>
                <Link
                  href="/products"
                  className="inline-block py-1 transition-colors hover:text-primary"
                >
                  Semua Sneaker
                </Link>
              </li>
              <li>
                <Link
                  href="/products?availability=READY_STOCK"
                  className="inline-block py-1 transition-colors hover:text-primary"
                >
                  Ready Stock
                </Link>
              </li>
              <li>
                <Link
                  href="/products?availability=PRE_ORDER"
                  className="inline-block py-1 transition-colors hover:text-primary"
                >
                  Pre-Order
                </Link>
              </li>
              <li>
                <Link
                  href="/collections/steal-deal"
                  className="inline-block py-1 transition-colors hover:text-primary"
                >
                  Steal Deal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-2 text-[11px] font-semibold tracking-widest text-foreground uppercase">
              Bantuan
            </h3>
            <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
              <li>
                <Link
                  href="/size-guide"
                  className="inline-block py-1 transition-colors hover:text-primary"
                >
                  Panduan Ukuran
                </Link>
              </li>
              <li>
                <Link
                  href="/authenticity"
                  className="inline-block py-1 transition-colors hover:text-primary"
                >
                  Keaslian
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="inline-block py-1 transition-colors hover:text-primary"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="inline-block py-1 transition-colors hover:text-primary"
                >
                  Syarat &amp; Ketentuan
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            BCA · Mandiri · BNI · BRI · QRIS · GoPay
          </p>
          <p className="text-xs text-muted-foreground">
            &copy; {year} SoleCraft Footwear
          </p>
        </div>
      </div>

      {/* Desktop Multi-Column Footer (lg:, unchanged) */}
      <div className="hidden lg:block">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-12 gap-8 px-10 py-[72px] xl:px-12">
          {/* Column 1: Brand (col-span-4) */}
          <div className="col-span-4 flex flex-col gap-4">
            <Link href="/" className="inline-flex flex-col items-start">
              <span className="font-display text-[22px] font-semibold tracking-[0.1em] leading-none text-foreground">
                SOLECRAFT
              </span>
              <span className="mt-1 text-[11px] font-semibold tracking-[0.14em] leading-none text-muted-foreground uppercase">
                FOOTWEAR
              </span>
            </Link>

            <p className="max-w-xs text-[15px] leading-[1.6] text-muted-foreground">
              Butik sneaker dan alas kaki multi-brand original terkurasi di
              Indonesia.
            </p>

            <div className="flex items-center gap-1.5 pt-1">
              {[
                {
                  icon: ShieldCheck,
                  label: "Jaminan Keaslian",
                  href: "/authenticity",
                  external: false,
                },
                {
                  icon: Ruler,
                  label: "Size Guide Brand",
                  href: "/size-guide",
                  external: false,
                },
                {
                  icon: HelpCircle,
                  label: "Bantuan & FAQ",
                  href: "/faq",
                  external: false,
                },
                {
                  icon: Mail,
                  label: "Email Kontak",
                  href: "mailto:concierge@solecraft.id",
                  external: true,
                },
              ].map((item) => {
                const Icon = item.icon;
                if (item.external) {
                  return (
                    <a
                      key={item.label}
                      href={item.href}
                      aria-label={item.label}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors duration-150 hover:border-primary hover:text-primary"
                    >
                      <Icon className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                    </a>
                  );
                }
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    aria-label={item.label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors duration-150 hover:border-primary hover:text-primary"
                  >
                    <Icon className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>

            <div className="pt-2">
              <p className="text-[11px] font-semibold tracking-[0.1em] text-text-muted uppercase">
                Pembayaran Terverifikasi Midtrans
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PAYMENT_METHODS.map((method) => (
                  <span
                    key={method}
                    className="rounded-[4px] border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                  >
                    {method}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Column 2: Shop (col-span-2 col-start-6) */}
          <div className="col-span-2 col-start-6 flex flex-col gap-4">
            <h3 className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
              Belanja
            </h3>
            <ul className="flex flex-col gap-2 text-[15px] leading-[1.6] text-muted-foreground">
              {[
                { label: "Semua Sneaker", href: "/products" },
                { label: "Pria", href: "/products?gender=MEN" },
                { label: "Wanita", href: "/products?gender=WOMEN" },
                { label: "Produk Terbaru", href: "/products?sort=newest" },
                { label: "Terlaris", href: "/products?sort=bestseller" },
                { label: "Steal Deal", href: "/collections/steal-deal" },
                { label: "Pre-Order", href: "/products?availability=PRE_ORDER" },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition-colors duration-150 hover:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: About (col-span-2) */}
          <div className="col-span-2 flex flex-col gap-4">
            <h3 className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
              Tentang Kami
            </h3>
            <ul className="flex flex-col gap-2 text-[15px] leading-[1.6] text-muted-foreground">
              {[
                { label: "Tentang SoleCraft", href: "/authenticity" },
                { label: "Jaminan Legit Check", href: "/authenticity" },
                { label: "Size Guide", href: "/size-guide" },
                { label: "Jelajahi Katalog", href: "/products" },
                { label: "Kontak & FAQ", href: "/faq" },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition-colors duration-150 hover:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Customer Care (col-span-3) */}
          <div className="col-span-3 flex flex-col gap-4">
            <h3 className="text-[12px] font-semibold tracking-[0.12em] text-foreground uppercase">
              Layanan Pelanggan
            </h3>
            <ul className="flex flex-col gap-2 text-[15px] leading-[1.6] text-muted-foreground">
              {[
                { label: "Lacak Pesanan", href: "/account/orders" },
                { label: "Info Pengiriman", href: "/faq" },
                { label: "Tukar Ukuran & Retur", href: "/terms" },
                { label: "FAQ", href: "/faq" },
                { label: "Kebijakan Privasi", href: "/terms" },
                { label: "Syarat & Ketentuan", href: "/terms" },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition-colors duration-150 hover:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="border-t border-border">
          <div className="mx-auto flex w-full max-w-[1520px] items-center justify-between gap-2 px-10 py-6 text-[12px] text-muted-foreground xl:px-12">
            <p>&copy; {year} SoleCraft. Seluruh hak cipta dilindungi.</p>
            <p>Keaslian terkurasi di setiap langkah.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
