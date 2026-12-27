import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

export default function GlobalNotFound() {
  return (
    <div className="flex min-h-[70vh] w-full items-center bg-background-alt">
      <div className="mx-auto w-full max-w-[1520px] px-6 py-20 lg:px-10 xl:px-12">
        <div className="mx-auto max-w-xl rounded-[8px] border border-border bg-background p-8 text-center sm:p-12">
          <span className="inline-flex rounded-full border border-border bg-surface px-3.5 py-1 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase tabular-nums">
            404 · Page Not Found
          </span>

          <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Halaman Tidak Ditemukan
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Tautan atau sepatu yang Anda cari mungkin sudah dipindahkan, stoknya
            habis, atau alamat URL keliru.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/products"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover sm:w-auto"
            >
              <span>Explore Sneakers</span>
              <ArrowRight className="h-4 w-4 stroke-[1.5]" />
            </Link>
            <Link
              href="/"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] border border-border bg-background px-6 text-xs font-semibold tracking-[0.12em] text-foreground uppercase transition-colors hover:border-primary sm:w-auto"
            >
              <Search className="h-4 w-4 stroke-[1.5]" />
              <span>Back to Homepage</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
