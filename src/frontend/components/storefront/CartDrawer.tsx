"use client";

import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import {
  selectCartCount,
  selectCartSubtotal,
  useCartStore,
} from "@/frontend/stores/cart.store";
import { formatIDR } from "@/shared/utils/format-currency";
import { Sheet } from "@/frontend/components/ui/sheet";
import { Button } from "@/frontend/components/ui/button";
import { Badge } from "@/frontend/components/ui/badge";
import { SneakerImage } from "./SneakerImage";

const FREE_SHIPPING_THRESHOLD = 2000000;

export function CartDrawer() {
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotal = useCartStore(selectCartSubtotal);
  const totalCount = useCartStore(selectCartCount);

  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShipPercent = Math.min(
    100,
    Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeCart();
      }}
      side="right"
      title={`Keranjang Belanja (${totalCount})`}
      description="Stok & harga per ukuran diverifikasi langsung saat checkout"
    >
      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-surface text-muted-foreground">
            <ShoppingBag className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
          </div>
          <h3 className="mt-5 font-display text-base font-semibold text-foreground">
            Keranjang belanja Anda masih kosong
          </h3>
          <p className="mt-2 max-w-xs text-sm text-muted-foreground">
            Jelajahi sneaker kurasi 100% original &amp; terverifikasi Legit Check
            dari Nike, Jordan, Adidas, New Balance, hingga ASICS.
          </p>
          <Link
            href="/products"
            onClick={closeCart}
            className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-wider text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
          >
            <span>Jelajahi Sneaker</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          {/* Free Shipping Progress Strip */}
          <div className="border-b border-border bg-background-alt px-6 py-3.5">
            <div className="flex items-center justify-between text-xs">
              {remainingForFreeShip === 0 ? (
                <span className="font-medium text-badge-ready-fg">
                  Anda mendapatkan gratis ongkir pengiriman double-box!
                </span>
              ) : (
                <span className="text-muted-foreground">
                  Tambah{" "}
                  <strong className="font-semibold text-foreground tabular-nums">
                    {formatIDR(remainingForFreeShip)}
                  </strong>{" "}
                  lagi untuk Gratis Ongkir
                </span>
              )}
              <span className="text-[11px] text-text-muted tabular-nums">
                {freeShipPercent}%
              </span>
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${freeShipPercent}%` }}
              />
            </div>
          </div>

          {/* Cart Items */}
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-4 rounded-[8px] border border-border bg-background p-3.5"
              >
                <Link
                  href={`/products/${item.productSlug}`}
                  onClick={closeCart}
                  className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[6px] bg-surface"
                >
                  <SneakerImage
                    src={item.imageUrl}
                    alt={item.productName}
                    brandName={item.brandName}
                    sku={item.sku}
                    colorway={item.colorway}
                    sizes="96px"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${item.productSlug}`}
                        onClick={closeCart}
                        className="line-clamp-2 text-sm font-semibold leading-snug text-foreground hover:text-primary"
                      >
                        {item.productName}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        aria-label={`Remove ${item.productName}`}
                        className="shrink-0 rounded-[4px] p-1 text-text-muted transition-colors hover:bg-badge-deal-bg hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[4px] bg-surface px-2 py-0.5 text-[11px] font-medium text-foreground tabular-nums">
                        EU {item.sizeEu}
                      </span>
                      {item.availabilityType === "READY_STOCK" ? (
                        <Badge variant="ready" className="px-2 py-0 text-[10px]">
                          <span className="h-1.5 w-1.5 rounded-full bg-badge-ready-fg" />
                          Ready Stock
                        </Badge>
                      ) : (
                        <Badge variant="preorder" className="px-2 py-0 text-[10px]">
                          <span className="h-1.5 w-1.5 rounded-full bg-badge-po-fg" />
                          Pre-Order {item.poEtaDays ? `${item.poEtaDays}d` : "7–14d"}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-[4px] border border-border bg-background">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="inline-flex h-7 w-7 items-center justify-center text-foreground transition-colors hover:bg-background-alt"
                      >
                        <Minus className="h-3 w-3 stroke-[1.5]" aria-hidden="true" />
                      </button>
                      <span className="min-w-7 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.stock}
                        onClick={() =>
                          updateQuantity(item.variantId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="inline-flex h-7 w-7 items-center justify-center text-foreground transition-colors hover:bg-background-alt disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3 stroke-[1.5]" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-semibold text-foreground tabular-nums">
                        {formatIDR(item.price * item.quantity)}
                      </p>
                      {item.compareAtPrice && item.compareAtPrice > item.price && (
                        <p className="text-[11px] text-text-muted line-through tabular-nums">
                          {formatIDR(item.compareAtPrice * item.quantity)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Sticky Checkout Footer */}
          <div className="border-t border-border bg-background px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="text-base font-bold text-foreground tabular-nums">
                {formatIDR(subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-text-muted">
              Ongkir &amp; kode voucher (misal{" "}
              <span className="font-semibold text-foreground">SOLECRAFT10</span>)
              dihitung di halaman checkout.
            </p>

            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/checkout"
                onClick={closeCart}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-primary text-xs font-semibold tracking-wider text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
              >
                <span>Lanjut ke Checkout</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Button variant="outline" className="w-full" onClick={closeCart}>
                Lanjutkan Belanja
              </Button>
            </div>

            <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-text-muted">
              <ShieldCheck
                className="h-3.5 w-3.5 stroke-[1.5] text-badge-ready-fg"
                aria-hidden="true"
              />
              <span>100% Legit Check • Pembayaran Aman Midtrans</span>
            </div>
          </div>
        </>
      )}
    </Sheet>
  );
}
