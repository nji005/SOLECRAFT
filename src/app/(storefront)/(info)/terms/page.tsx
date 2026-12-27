import type { Metadata } from "next";
import { FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description:
    "Syarat dan ketentuan layanan belanja, pembayaran Midtrans, Pre-Order, dan kebijakan pengembalian di SoleCraft Indonesia.",
};

const SECTIONS = [
  {
    title: "1. Ketentuan Umum & Keaslian Produk",
    body: "Seluruh produk yang dipasarkan melalui platform SoleCraft adalah produk 100% autentik (Brand New In Box). SoleCraft merupakan butik sneaker multi-brand independen dan tidak berafiliasi langsung secara korporasi dengan pemilik merek dagang yang ditampilkan.",
  },
  {
    title: "2. Harga Per Ukuran & Ketersediaan Stok",
    body: "Harga ditampilkan dalam Rupiah (IDR) dan dapat berbeda antar ukuran EU sesuai harga pasar. Stok dikunci secara atomik pada saat pesanan dibuat di halaman checkout. Harga final yang berlaku adalah harga yang terverifikasi oleh server SoleCraft pada saat transaksi dibuat.",
  },
  {
    title: "3. Ketentuan Pembayaran (Midtrans)",
    body: "Pembayaran diproses melalui Midtrans Snap. Pesanan dengan status PENDING yang tidak diselesaikan dalam batas waktu pembayaran akan otomatis dibatalkan (EXPIRED) oleh sistem dan stok dikembalikan secara otomatis.",
  },
  {
    title: "4. Pengiriman Ready Stock & Estimasi Pre-Order",
    body: "Pesanan Ready Stock dikirim maksimal 1–2 hari kerja setelah pembayaran terkonfirmasi (PAID). Pesanan Pre-Order memiliki estimasi pengerjaan dan pengiriman 7–14 hari kerja (sesuai label ETA masing-masing varian) dan tidak dapat dibatalkan sepihak setelah masuk tahap pemrosesan.",
  },
  {
    title: "5. Kebijakan Penukaran & Klaim Keaslian",
    body: "Pengajuan tukar ukuran hanya berlaku untuk produk Ready Stock dalam waktu 3×24 jam sejak paket diterima, dengan syarat produk dalam kondisi deadstock, belum dipakai, boks asli tidak rusak, dan segel SoleCraft Verified Tag masih utuh. Klaim keaslian wajib disertai video unboxing tanpa jeda.",
  },
  {
    title: "6. Privasi & Keamanan Akun",
    body: "Data pribadi dan alamat pengiriman Anda hanya digunakan untuk memproses pesanan, verifikasi pengiriman, dan layanan pelanggan SoleCraft. SoleCraft tidak pernah menyimpan nomor kartu kredit secara langsung karena seluruh data pembayaran dienkripsi oleh Midtrans.",
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-[1520px] px-6 py-12 lg:px-10 lg:py-16 xl:px-12">
      <div className="max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1 text-xs font-semibold tracking-[0.12em] text-primary uppercase">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Legal &amp; Policy</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Syarat &amp; Ketentuan
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Terakhir diperbarui: Desember 2026 • SoleCraft Indonesia
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {SECTIONS.map((section) => (
          <section
            key={section.title}
            className="rounded-[8px] border border-border bg-background-alt p-6"
          >
            <h2 className="font-display text-lg font-semibold text-foreground">
              {section.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
