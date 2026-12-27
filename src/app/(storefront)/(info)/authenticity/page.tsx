import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Eye,
  FileCheck2,
  Fingerprint,
  ScanLine,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Jaminan Keaslian & Legit Check",
  description:
    "Standar inspeksi 6-titik SoleCraft Legit Check dan garansi uang kembali 100% untuk setiap pasang sneaker yang Anda beli.",
};

const INSPECTION_POINTS = [
  {
    icon: Box,
    title: "1. Box, SKU & Label Pabrik",
    description:
      "Verifikasi font, barcode, dimensi kotak, warna kertas tisu, hingga konsistensi Style Code (SKU) pabrik resmi.",
  },
  {
    icon: Eye,
    title: "2. Material Upper & Konstruksi",
    description:
      "Pemeriksaan tekstur kulit, suede, mesh, proporsi panel, dan kerapian jahitan pada setiap sudut sepatu.",
  },
  {
    icon: ScanLine,
    title: "3. UV-Light & Invisible Marks",
    description:
      "Pemindaian lampu ultraviolet untuk mendeteksi jejak lem tidak standar, stamp pabrik replika, dan pola jahitan tersembunyi.",
  },
  {
    icon: Fingerprint,
    title: "4. Size Tag, Insole & Midsole",
    description:
      "Pengecekan mikro pada tipografi size tag dalam, cetakan logo insole, jahitan strobel, hingga bobot midsole.",
  },
  {
    icon: FileCheck2,
    title: "5. Cross-Check Database Internal",
    description:
      "Perbandingan langsung terhadap arsip autentikasi internal SoleCraft serta mitra legitimasi internasional.",
  },
  {
    icon: ShieldCheck,
    title: "6. Penyegelan SoleCraft Authentic Tag",
    description:
      "Hanya pasangan yang lulus 100% seluruh inspeksi yang dipasangi segel SoleCraft Verified Tag dan dikirim dengan double-box.",
  },
];

export default function AuthenticityPage() {
  return (
    <div className="mx-auto w-full max-w-[1520px] px-6 py-12 lg:px-10 lg:py-16 xl:px-12">
      {/* Header */}
      <div className="rounded-[8px] border border-border bg-surface-dark px-6 py-12 text-background sm:px-12">
        <div className="inline-flex items-center gap-2 rounded-full border border-background/20 bg-background/10 px-3.5 py-1 text-xs font-semibold tracking-[0.12em] text-background uppercase">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>100% Authentic Guarantee</span>
        </div>
        <h1 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-tight tracking-tight text-background sm:text-5xl">
          Zero Counterfeits. Terverifikasi Sebelum Dikirim.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-background/85 sm:text-base">
          Di SoleCraft, keaslian bukan sekadar janji — melainkan protokol wajib.
          Setiap pasang sneaker dari seluruh jaringan kurasi global kami wajib
          melewati inspeksi fisik 6-titik oleh tim Legit Check spesialis.
        </p>
      </div>

      {/* 6 Inspection Points */}
      <section className="mt-14">
        <h2 className="font-display text-2xl font-semibold text-foreground sm:text-3xl">
          Protokol 6-Titik SoleCraft Legit Check
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {INSPECTION_POINTS.map((point) => {
            const Icon = point.icon;
            return (
              <div
                key={point.title}
                className="rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface text-foreground">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-foreground">
                  {point.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {point.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Refund Promise */}
      <section className="mt-14 rounded-2xl border border-badge-ready-border bg-badge-ready-bg/60 p-6 sm:p-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-badge-ready-fg">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span className="font-display text-lg font-bold">
                Garansi Uang Kembali 100% + Ongkir
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-foreground/80">
              Jika produk yang Anda terima terbukti tidak autentik melalui
              layanan third-party legit check terpercaya (dengan segel SoleCraft
              masih terpasang utuh), kami menjamin pengembalian dana 100% penuh
              dalam 2×24 jam kerja.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <span>Belanja dengan Tenang</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
