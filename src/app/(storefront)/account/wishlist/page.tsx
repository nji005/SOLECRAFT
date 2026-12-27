import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Heart } from "lucide-react";
import { getServerSession } from "@/server/auth";
import { getUserWishlistProducts } from "@/server/services/order.service";
import { CatalogProductCard } from "@/frontend/components/storefront/CatalogProductCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saved Wishlist",
  description: "Your saved authentic sneaker pairs at SoleCraft.",
};

export default async function AccountWishlistPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/login?callbackUrl=/account/wishlist");
  }

  const products = await getUserWishlistProducts(session.user.id);

  return (
    <section aria-label="Saved Wishlist">
      <div className="mb-6 flex items-end justify-between border-b border-border pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">
            Saved Wishlist ({products.length})
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pairs you&apos;ve bookmarked for your rotation.
          </p>
        </div>
        <Link
          href="/products"
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-primary-hover"
        >
          <span>Explore Catalog</span>
          <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="rounded-[8px] border border-border bg-background-alt px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
            <Heart className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
            Your wishlist is empty
          </h3>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Tap the heart icon on any sneaker card or product page to save pairs
            here.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-5 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase hover:bg-primary-hover"
          >
            <span>Browse Sneakers</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
