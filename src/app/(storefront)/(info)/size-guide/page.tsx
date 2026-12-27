import type { Metadata } from "next";
import { Ruler } from "lucide-react";
import { getAllBrandsWithSizeGuides } from "@/server/services/brand.service";
import { SizeGuideTabs } from "@/frontend/components/storefront/SizeGuideTabs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panduan Ukuran (Size Guide)",
  description:
    "Tabel konversi ukuran sepatu resmi US, UK, EU, dan CM untuk Nike, Jordan, Adidas, New Balance, ASICS, Puma, dan Reebok di SoleCraft.",
};

const MEASUREMENT_STEPS = [
  {
    step: "01",
    title: "Siapkan Kertas & Dinding",
    description:
      "Letakkan selembar kertas di lantai rata menempel dinding. Berdirilah dengan tumit menyentuh dinding menggunakan kaus kaki harian.",
  },
  {
    step: "02",
    title: "Tandai Ujung Jari Terpanjang",
    description:
      "Beri tanda pensil tepat di ujung jari kaki paling panjang pada kedua kaki (ukur kaki kanan dan kiri karena panjangnya sering berbeda).",
  },
  {
    step: "03",
    title: "Cocokkan dengan Kolom CM",
    description:
      "Ukur panjang dalam sentimeter (CM). Jika kaki Anda lebar atau berada di antara dua ukuran, naikkan 0.5 size untuk kenyamanan ekstra.",
  },
];

export default async function SizeGuidePage() {
  const brands = await getAllBrandsWithSizeGuides();

  return (
    <div className="mx-auto w-full max-w-[1520px] px-6 py-12 lg:px-10 lg:py-16 xl:px-12">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1 text-xs font-semibold tracking-[0.12em] text-primary uppercase">
          <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Per-Brand Conversion Chart</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Panduan Ukuran Sepatu
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Setiap brand memiliki standar pemotongan dan konversi EU/US/UK/CM yang
          berbeda. Pilih brand di bawah ini untuk melihat panduan ukuran akurat
          sebelum memilih varian di SoleCraft.
        </p>
      </div>

      <div className="mt-10">
        <SizeGuideTabs brands={brands} />
      </div>

      {/* How to Measure Guide */}
      <section className="mt-14">
        <h2 className="font-display text-2xl font-semibold text-foreground">
          Cara Mengukur Panjang Kaki (CM)
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {MEASUREMENT_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-[8px] border border-border bg-background-alt p-6"
            >
              <span className="text-xs font-semibold tracking-[0.12em] text-primary tabular-nums">
                LANGKAH {item.step}
              </span>
              <h3 className="mt-2 font-display text-base font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
