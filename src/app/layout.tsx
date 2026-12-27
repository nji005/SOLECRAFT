import type { Metadata } from "next";
import "./globals.css";

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SoleCraft Footwear — Curated Multi-Brand Authentic Sneakers",
    template: "%s | SoleCraft Footwear",
  },
  description:
    "Thoughtfully curated multi-brand authentic sneakers in Indonesia. Verified 100% Legit Check, transparent per-size IDR pricing, Ready Stock & Pre-Order.",
  keywords: [
    "sneakers original indonesia",
    "sepatu authentic",
    "air jordan",
    "nike dunk",
    "adidas samba",
    "new balance 550",
    "solecraft footwear",
  ],
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "SoleCraft Footwear",
    title: "SoleCraft Footwear — Curated Multi-Brand Authentic Sneakers",
    description:
      "Multi-brand authentic sneakers verified 100% Legit Check with transparent per-size IDR pricing across Indonesia.",
    images: [{ url: "/images/stitch/hero-1.webp", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "SoleCraft Footwear — Curated Multi-Brand Authentic Sneakers",
    description:
      "Multi-brand authentic sneakers verified 100% Legit Check with transparent per-size IDR pricing.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground">
        {children}
      </body>
    </html>
  );
}
