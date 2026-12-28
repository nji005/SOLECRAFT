import { AnnouncementBar } from "@/frontend/components/storefront/AnnouncementBar";
import { Navbar } from "@/frontend/components/storefront/Navbar";
import { Footer } from "@/frontend/components/storefront/Footer";
import { CartDrawer } from "@/frontend/components/storefront/CartDrawer";

export default function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
