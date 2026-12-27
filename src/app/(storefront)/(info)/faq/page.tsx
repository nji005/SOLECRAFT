import type { Metadata } from "next";
import Link from "next/link";
import { HelpCircle } from "lucide-react";
import {
  Accordion,
  type AccordionItemData,
} from "@/frontend/components/ui/accordion";

export const metadata: Metadata = {
  title: "Pertanyaan Umum (FAQ)",
  description:
    "Jawaban lengkap seputar keaslian sneaker, perbedaan Ready Stock & Pre-Order, harga per ukuran, pembayaran Midtrans, dan pengiriman di SoleCraft.",
};

const FAQ_ITEMS: AccordionItemData[] = [
  {
    id: "auth",
    question: "Apakah semua sepatu di SoleCraft 100% Original (Authentic)?",
    answer:
      "Ya, 100% original (Brand New In Box / Deadstock). Kami tidak pernah menjual barang replika, UA, atau kualitas mirror. Setiap pasang melewati inspeksi 6-titik SoleCraft Legit Check dan dilengkapi segel verifikasi sebelum dikirim.",
  },
  {
    id: "per-size-price",
    question: "Mengapa harga sepatu berbeda-beda untuk setiap ukuran EU?",
    answer:
      "Mengikuti dinamika pasar sneaker global (secondary & boutique market), ketersediaan tiap ukuran berbeda. Ukuran populer atau langka memiliki harga pasar tersendiri. Anda selalu melihat harga final secara transparan tepat saat memilih ukuran EU.",
  },
  {
    id: "ready-vs-po",
    question: "Apa perbedaan status Ready Stock dan Pre-Order (PO)?",
    answer:
      "Ready Stock berarti sepatu tersedia di gudang Jakarta kami dan siap dikirim dalam 1×24 jam kerja (mendukung Same-Day / Instant untuk area Jabodetabek). Pre-Order (PO) berarti sepatu didatangkan dari jaringan mitra terpercaya kami di luar negeri dengan estimasi tiba 7–14 hari kerja (tertera jelas di setiap ukuran).",
  },
  {
    id: "payment",
    question: "Metode pembayaran apa saja yang tersedia?",
    answer:
      "Seluruh pembayaran diproses secara aman melalui Midtrans Snap. Kami menerima QRIS, GoPay, Virtual Account (BCA, Mandiri, BNI, BRI, Permata), serta Kartu Kredit Visa & Mastercard dengan verifikasi otomatis tanpa perlu kirim bukti transfer manual.",
  },
  {
    id: "shipping",
    question: "Bagaimana keamanan pengemasan saat pengiriman?",
    answer:
      "Semua pesanan dikirim menggunakan lapisan pelindung Double-Box serta bubble wrap agar kotak sepatu asli (OG Box) tetap mulus sampai tujuan. Nomor resi otomatis muncul di halaman Akun > Riwayat Pesanan setelah paket dikirim.",
  },
  {
    id: "exchange",
    question: "Apakah bisa tukar ukuran jika kebesaran atau kekecilan?",
    answer:
      "Untuk item Ready Stock, penukaran ukuran dapat diajukan maksimal 3 hari setelah barang diterima selama sepatu belum dipakai di luar ruangan, kotak asli utuh, dan segel SoleCraft masih terpasang (menyesuaikan selisih harga ukuran jika ada). Untuk pesanan Pre-Order bersifat final dan tidak dapat dibatalkan.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto w-full max-w-[1520px] px-6 py-12 lg:px-10 lg:py-16 xl:px-12">
      <div className="max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1 text-xs font-semibold tracking-[0.12em] text-primary uppercase">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Help Center</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Temukan jawaban cepat mengenai keaslian, harga per ukuran, Pre-Order,
          hingga pembayaran Midtrans.
        </p>
      </div>

      <div className="mt-10 max-w-4xl">
        <Accordion items={FAQ_ITEMS} defaultOpenId="auth" />
      </div>

      <div className="mt-10 max-w-4xl rounded-[8px] border border-border bg-surface p-6 text-sm text-muted-foreground">
        Masih punya pertanyaan lain seputar ukuran atau ketersediaan grail
        tertentu? Cek{" "}
        <Link
          href="/size-guide"
          className="font-semibold text-foreground underline"
        >
          Panduan Ukuran
        </Link>{" "}
        atau hubungi concierge kami di{" "}
        <span className="font-mono font-semibold text-foreground">
          concierge@solecraft.id
        </span>
        .
      </div>
    </div>
  );
}
