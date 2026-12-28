import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Heart } from "lucide-react";
import { getServerSession } from "@/server/auth";
import { getUserWishlistProducts } from "@/server/services/order.service";
import { CatalogProductCard } from "@/frontend/components/storefront/CatalogProductCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Wishlist Tersimpan",
  description: "Daftar sneaker autentik pilihan yang Anda simpan di SoleCraft.",
};

export default async function AccountWishlistPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/login?callbackUrl=/account/wishlist");
  }

  const products = await getUserWishlistProducts(session.user.id);

  return (
    <section aria-label="Wishlist Tersimpan">
      <div className="mb-4 flex items-end justify-between gap-3 border-b border-border pb-3 lg:mb-6 lg:pb-4">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold text-foreground lg:text-xl">
            Wishlist Tersimpan ({products.length})
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground lg:mt-1 lg:text-sm">
            Koleksi sneaker yang Anda tandai untuk rotasi berikutnya.
          </p>
        </div>
        <Link
          href="/products"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover lg:min-h-0 lg:text-sm"
        >
          <span>Jelajahi Katalog</span>
          <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="rounded-[8px] border border-border bg-background px-6 py-12 text-center lg:bg-background-alt lg:py-16">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background-alt text-muted-foreground lg:bg-background">
            <Heart className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-display text-base font-semibold text-foreground lg:text-lg">
            Wishlist Anda masih kosong
          </h3>
          <p className="mt-1.5 text-xs text-muted-foreground lg:text-sm">
            Ketuk ikon hati pada kartu produk atau halaman detail sneaker untuk
            menyimpannya di sini.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-primary px-5 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase hover:bg-primary-hover lg:h-10 lg:min-h-0"
          >
            <span>Belanja Sneaker</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-3 lg:gap-6">
          {products.map((product) => (
            <CatalogProductCard
              key={product.id}
              product={product}
              initialWishlisted
            />
          ))}
        </div>
      )}
    </section>
  );
}
