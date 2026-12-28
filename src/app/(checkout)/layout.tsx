import { CartDrawer } from "@/frontend/components/storefront/CartDrawer";
import { CheckoutHeader } from "@/frontend/components/storefront/checkout/CheckoutHeader";

export default function CheckoutLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background-alt text-foreground lg:bg-background">
      {/* Distraction-Free Stitch Checkout Header (56px mobile / 72px desktop) */}
      <CheckoutHeader />

      <main className="flex-1">{children}</main>
      <CartDrawer />
    </div>
  );
}
