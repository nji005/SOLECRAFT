# SoleCraft — Multi-Brand Authentic Sneaker E-Commerce

[![Next.js](https://img.shields.io/badge/Next.js-15.5-1F1D1A?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.1-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Better Auth](https://img.shields.io/badge/Better_Auth-1.3-6E543E?style=flat-square)](https://www.better-auth.com/)
[![Midtrans](https://img.shields.io/badge/Midtrans-Core_API-002855?style=flat-square)](https://midtrans.com/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Signed_Upload-3448C5?style=flat-square&logo=cloudinary&logoColor=white)](https://cloudinary.com/)
[![Resend](https://img.shields.io/badge/Resend-Transactional_Email-1F1D1A?style=flat-square)](https://resend.com/)
[![Vitest](https://img.shields.io/badge/Vitest-5.1-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

**SoleCraft** adalah platform e-commerce full-stack untuk penjualan sepatu dan sneaker multi-brand autentik (*Ready Stock* & *Pre-Order*) dengan mata uang Rupiah (`IDR`) dan identitas visual editorial minimalis **Warm Walnut & Alabaster** (`#6E543E`, `#F7F5F2`, `#F4F1EC`, `1px #E8E3DC`).

Dibangun menggunakan **Next.js 15 App Router**, **Prisma + MySQL**, **Better Auth**, **Midtrans Core API**, **Cloudinary Direct Signed Upload**, dan **Resend**, SoleCraft menghadirkan alur belanja lengkap mulai dari katalog harga per ukuran, halaman pembayaran mandiri tanpa popup, hingga manajemen operasional admin dan verifikasi keaslian (*Legit Check*).

---

## Fitur Utama

### 1. Storefront & Penemuan Produk
- **Katalog Multi-Filter Berpaginasi Database (`/products`, `/collections/[slug]`):** Filter SSR sinkron URL `searchParams` berdasarkan `brand`, `category`/siluet, `gender`, `size`, `availability` (`READY_STOCK` / `PRE_ORDER`), rentang harga (`minPrice`–`maxPrice`), dan pengurutan (`bestseller`, `newest`, `price_asc`, `price_desc`) dengan paginasi `skip`/`take` dan agregasi harga di tingkat database.
- **Live Search & Style Code (SKU) (`/api/search`, `/search`):** Pencarian real-time di Navbar yang mencocokkan nama sneaker, brand, colorway, serta **Style Code / SKU** (misal `CZ0790-102`, `BB550WT1`) dengan prioritas pencocokan SKU eksak/prefiks.
- **Harga & Ketersediaan Dinamis per Ukuran (`/products/[slug]`):** Setiap varian ukuran (`EU` / `US` / `UK` / `CM`) memiliki harga IDR, harga coret (*Steal Deal*), stok, dan status *Ready Stock* vs *Pre-Order (Est. X–Y hari)* sendiri.
- **Size Guide Dinamis per Brand & Wishlist:** Modal tabel konversi ukuran US/UK/EU/CM yang dibaca dari `Brand.sizeGuideJson` serta fitur *Wishlist* tersinkron ke MySQL.

### 2. Checkout & Pembayaran Mandiri (Midtrans Core API)
- **Halaman Pembayaran Internal (`/payment/[orderCode]`):** Pembeli memilih metode bayar langsung di `/checkout` (**Transfer Virtual Account**: BCA, Mandiri Bill, BNI, BRI, Permata; serta **QRIS & GoPay**) lalu diarahkan ke halaman instruksi pembayaran mandiri tanpa popup (mendukung fallback otomatis ke Midtrans Snap *inline embed* bila Core API mengembalikan HTTP `402` pada akun merchant).
- **Countdown Timer & Auto-Polling Status:** Batas waktu pembayaran 15 menit (`paymentExpiresAt`) dengan *countdown* real-time, tombol **Salin** VA / Biller Code / Bill Key / Nominal, accordion panduan bayar per bank/e-wallet, serta *auto-polling* status setiap 10 detik.
- **Kedaluwarsa & Sinkronisasi Pembatalan Otomatis:** Endpoint cron terproteksi `/api/cron/expire-orders` (terjadwal setiap 5 menit di `vercel.json`) serta *lazy reconciliation* saat membuka `/payment/[orderCode]` atau `/account/orders` yang menyinkronkan pembatalan ke Midtrans (`cancel` / `expire` API) dan mengembalikan stok + kuota voucher secara atomik.
- **Ongkir Berbasis Zona & Berat + Kurir Instan:** Perhitungan ongkir server-side di `shipping.service.ts` berbasis zona provinsi & berat total (dengan dukungan tarif real-time **Biteship** opsional bila `BITESHIP_API_KEY` diisi) serta validasi cakupan Jakarta/Jabodetabek untuk kurir instan (*Ready Stock only*).
- **Voucher Promo & Batas per Akun:** Validasi diskon (`PERCENTAGE` + `maxDiscount` / `FIXED`), minimal belanja, kuota, masa berlaku, dan pencegahan pemakaian berulang per akun melalui tabel `VoucherRedemption`.

### 3. Layanan Pascabeli & Kejujuran Konten
- **Email Transaksional, Verifikasi & Reset Kata Sandi (Resend):** Pengiriman otomatis untuk verifikasi akun saat daftar (`sendOnSignUp: true`), reset kata sandi (`/forgot-password`, `/reset-password`), pesanan dibuat, pembayaran terkonfirmasi, pengiriman + nomor resi, dan sambutan newsletter.
- **Tukar Ukuran & Retur 7 Hari (`deliveredAt`):** Pembeli dapat mengajukan tukar ukuran atau retur maksimal 7 hari sejak pesanan diterima (`Order.deliveredAt`) lengkap dengan unggah foto bukti aman ke Cloudinary (`/api/upload/customer-signature`).
- **Ulasan Pembeli Terverifikasi & Bukti *Legit Check*:** Hanya pesanan berstatus `DELIVERED` yang dapat menulis ulasan + mengunggah foto sneaker; rata-rata rating pada katalog & PDP hanya tampil jika terdapat ulasan nyata (`reviewCount > 0`). Admin juga dapat mengunggah dokumentasi foto & catatan *Legit Check* per pesanan yang langsung terlihat di halaman detail pesanan pembeli.
- **Manajemen Newsletter & Unsubscribe Satu-Klik:** Pendaftaran newsletter tersimpan di MySQL dengan kode voucher `WELCOME150K`, email sambutan, dan tautan berhenti berlangganan satu-klik `/newsletter/unsubscribe?token=...`.

### 4. Dashboard Admin (`/admin`)
- **Ringkasan Operasional (`/admin`):** Metrik pendapatan, pesanan tertunda, peringatan varian stok menipis, dan tabel pesanan terbaru.
- **Produk & *Variant Matrix* (`/admin/products`):** CRUD sneaker dengan matriks edit massal seluruh ukuran (harga, harga coret, stok, *Ready Stock* / *Pre-Order*, estimasi hari PO) dan **Cloudinary Direct Signed Upload**.
- **Manajemen Pesanan & Refund (`/admin/orders`):** Filter status, pencarian `orderCode`/email, *state machine* transisi status valid, input kurir & nomor resi, unggah bukti *Legit Check*, penandaan otomatis `needsManualRefund` (untuk pembayaran terlambat atau pembatalan order berbayar), dan aksi penyelesaian refund manual.
- **Modul Operasional Lengkap:** Manajemen Brand + editor tabel `sizeGuideJson` (`/admin/brands`), Kategori & Siluet parent-child (`/admin/categories`), Voucher (`/admin/vouchers`), Banner Homepage dengan dropdown CTA Link dinamis (`/admin/banners`), Pengajuan Retur (`/admin/returns`), serta daftar & ekspor CSV subscriber newsletter (`/admin/newsletter`).

---

## Arsitektur & Keamanan

SoleCraft menerapkan **Arsitektur 4 Zona** untuk menjaga batas tegas antara logika server, antarmuka klien, dan utilitas bersama:

```text
solecraft/
├── prisma/
│   ├── schema.prisma                # Skema relasional MySQL (15 model utama)
│   └── seed.ts                      # Seeder Admin, Customer, 7 Brand + Size Guide, Produk, Voucher, Banner
├── public/
│   └── images/stitch/               # Aset visual editorial & produk teroptimasi (.webp)
├── src/
│   ├── app/                         # Zona 1 — Next.js App Router (Pages, Layouts, Route Handlers, Server Actions)
│   │   ├── (storefront)/            # /, /products, /products/[slug], /collections/[slug], /search, /account/*, (info)/*
│   │   ├── (checkout)/              # /checkout, /payment/[orderCode]
│   │   ├── (auth)/                  # /login, /register, /forgot-password, /reset-password
│   │   ├── (admin)/admin/           # /admin, /products, /brands, /categories, /orders, /vouchers, /banners, /returns, /newsletter
│   │   ├── actions/                 # Server Actions (checkout, wishlist, address, return, review, newsletter, admin-*)
│   │   └── api/                     # auth/[...all], webhooks/midtrans, cron/expire-orders, search, upload/*, admin/newsletter/export
│   ├── server/                      # Zona 2 — Server-Only Logic (WAJIB diawali `import "server-only";`)
│   │   ├── db.ts, auth.ts, cloudinary.ts, midtrans.ts, email.ts
│   │   └── services/                # product, variant, brand, order, voucher, shipping, admin, admin-ops
│   ├── frontend/                    # Zona 3 — Client Components, Hooks & State
│   │   ├── components/              # ui/, storefront/, auth/, admin/
│   │   ├── lib/                     # auth-client.ts, utils.ts
│   │   └── stores/                  # cart.store.ts (Zustand persisted)
│   ├── shared/                      # Zona 4 — Isomorphic Code (Client & Server)
│   │   ├── schemas/                 # Validasi Zod bersama (auth, checkout, voucher, return, review, admin-*)
│   │   ├── types/                   # Definisi tipe TypeScript (product, payment, shipping, size-guide, admin)
│   │   └── utils/                   # format-currency, slugify, order-status, safe-redirect, voucher-calc, catalog-params
│   ├── __tests__/                   # Automated test suites (Vitest)
│   └── middleware.ts                # Proteksi rute /account, /admin, /checkout, /payment
├── next.config.ts                   # Remote image whitelist (Cloudinary & Midtrans QR)
├── vercel.json                      # Jadwal Vercel Cron (/api/cron/expire-orders tiap 5 menit)
└── vitest.config.ts
```

### Standar Keamanan & Keandalan
- **Isolasi Server Boundary:** Seluruh file di `src/server/*` diawali dengan `import "server-only";` dan tidak pernah diimpor oleh `src/frontend/*`.
- **RBAC Server-Side:** Setiap halaman `/admin/*`, admin Server Action, dan endpoint API admin memverifikasi `session.user.role === "ADMIN"` di server; unggah foto pelanggan (`/api/upload/customer-signature`) memverifikasi kepemilikan `orderId` & status `DELIVERED`.
- **Integritas Transaksi & Anti-Overselling:** Harga, diskon voucher, ongkir, dan `gross_amount` selalu dihitung ulang dari MySQL di server. Pengurangan stok, klaim voucher, dan pengembalian stok/voucher dibungkus `prisma.$transaction` dengan guard kondisional (`stock >= quantity`, `status: "PENDING"`).
- **Verifikasi Webhook Midtrans:** Memvalidasi `signature_key === SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)` menggunakan `crypto.timingSafeEqual`, memeriksa kecocokan `gross_amount`, menangani notifikasi ganda secara *idempotent*, serta menandai `needsManualRefund` bila pembayaran terlambat masuk setelah pesanan kedaluwarsa/dibatalkan.
- **Proteksi Injeksi & Redirect:** Validasi `callbackUrl` melalui `sanitizeCallbackUrl()` (mencegah *open redirect*), validasi protokol `http://`/`https://` pada URL gambar retur & ulasan, serta `escapeHtml()` & `sanitizeEmailUrl()` untuk seluruh template HTML email transaksional.

---

## Tech Stack

| Kategori | Teknologi | Versi (`package.json`) |
| :--- | :--- | :--- |
| **Framework & Runtime** | Next.js (App Router) & React | `^15.5.0` / `^19.1.0` |
| **Bahasa** | TypeScript | `^5.8.3` |
| **Styling & Ikon** | Tailwind CSS v4, tw-animate-css, Lucide React | `^4.1.0` / `^1.2.9` / `^0.511.0` |
| **Database & ORM** | MySQL + Prisma ORM (`prisma` & `@prisma/client`) | `^6.19.0` |
| **Autentikasi** | Better Auth (Email/Password + Google OAuth) | `^1.3.0` |
| **Pembayaran** | Midtrans (`midtrans-client` — Core API + Snap fallback) | `^1.4.3` |
| **Media Storage** | Cloudinary (Direct Signed Upload) | `^2.6.0` |
| **Email Transaksional** | Resend | `^6.51.2` |
| **State & Form Validasi** | Zustand, React Hook Form, Zod | `^5.0.4` / `^7.56.0` / `^3.24.4` |
| **Testing & Linting** | Vitest, ESLint (`eslint-config-next`) | `^5.1.2` / `^9.26.0` |

---

## Panduan Instalasi & Menjalankan Lokal

### Prasyarat
- **Node.js** v20+ (disarankan LTS) & **npm**
- **MySQL** 8.0+ (bisa menggunakan Laragon, XAMPP, Docker, atau MySQL lokal)

### Langkah Instalasi

1. **Clone repositori**
   ```bash
   git clone https://github.com/<username>/solecraft.git
   cd solecraft
   ```

2. **Instal dependensi**
   ```bash
   npm install
   ```

3. **Salin dan isi Environment Variables**
   ```bash
   cp .env.example .env
   ```
   *(Di Windows PowerShell: `Copy-Item .env.example .env`)*
   Buat database MySQL kosong bernama `solecraft`, lalu sesuaikan nilai `DATABASE_URL` dan kunci layanan pada `.env`.

4. **Jalankan migrasi Prisma**
   ```bash
   npx prisma migrate dev
   ```
   *(Atau gunakan `npm run db:push` untuk sinkronisasi skema cepat di lingkungan lokal.)*

5. **Seed data awal (Admin, Customer, 7 Brand + Size Guide, Produk, Voucher, Banner)**
   ```bash
   npm run db:seed
   ```
   > **Akun contoh hasil seed lokal:**
   > - Admin: `admin@solecraft.id` / `AdminSoleCraft123!` *(atau nilai `SEED_ADMIN_PASSWORD` di `.env`)*
   > - Customer: `customer@solecraft.id` / `CustomerSoleCraft123!`

6. **Jalankan server development**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser Anda (Dashboard Admin tersedia di `http://localhost:3000/admin`).

---

### Environment Variables (`.env.example`)

| Variabel | Status | Keterangan |
| :--- | :---: | :--- |
| `DATABASE_URL` | **Wajib** | Connection string MySQL Prisma (misal `mysql://root:@127.0.0.1:3306/solecraft`). |
| `NEXT_PUBLIC_APP_URL` | **Wajib** | URL dasar aplikasi (digunakan pada callback pembayaran & tautan email). |
| `BETTER_AUTH_SECRET` | **Wajib** | Secret acak minimal 32 karakter untuk signing sesi Better Auth. |
| `BETTER_AUTH_URL` | **Wajib** | Base URL server autentikasi Better Auth (samakan dengan `NEXT_PUBLIC_APP_URL`). |
| `SEED_ADMIN_PASSWORD` | Opsional *(Wajib di Prod)* | Password akun admin saat menjalankan `npm run db:seed`. Di produksi proses seed ditolak jika kosong. |
| `CRON_SECRET` | Opsional *(Wajib di Prod)* | Bearer token rahasia untuk melindungi endpoint `/api/cron/expire-orders`. |
| `ALLOW_LOCAL_PAYMENT_SIMULATION` | Opsional (Dev) | Default `"true"` di development agar halaman `/payment/[orderCode]` dapat diuji saat kunci Midtrans kosong. **Selalu diblokir di produksi.** |
| `GOOGLE_CLIENT_ID` | Opsional | Client ID Google OAuth. Jika kosong, tombol login Google tetap aman dan login Email/Password aktif normal. |
| `GOOGLE_CLIENT_SECRET` | Opsional | Client Secret Google OAuth. |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Opsional *(Wajib untuk upload)* | Nama cloud Cloudinary publik. |
| `CLOUDINARY_CLOUD_NAME` | Opsional *(Wajib untuk upload)* | Nama cloud Cloudinary server-side. |
| `CLOUDINARY_API_KEY` | Opsional *(Wajib untuk upload)* | API Key Cloudinary untuk *Signed Upload*. |
| `CLOUDINARY_API_SECRET` | Opsional *(Wajib untuk upload)* | API Secret Cloudinary untuk signing & penghapusan `publicId`. |
| `MIDTRANS_IS_PRODUCTION` | **Wajib** | `"false"` untuk Sandbox, `"true"` untuk Produksi. |
| `MIDTRANS_SERVER_KEY` | **Wajib (Prod)** | Server Key Midtrans untuk Core API charge, status check, cancel/expire, dan verifikasi webhook SHA-512. |
| `MIDTRANS_CLIENT_KEY` | Opsional | Client Key Midtrans (digunakan bila fallback Snap *inline embed* aktif). |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | Opsional | Client Key Midtrans publik untuk *inline embed*. |
| `NEXT_PUBLIC_MIDTRANS_SNAP_URL` | Opsional | URL script `snap.js` (Sandbox: `https://app.sandbox.midtrans.com/snap/snap.js`). |
| `RESEND_API_KEY` | Opsional (Fallback Log) | API Key Resend untuk email transaksional. Jika kosong di lokal, isi email dicatat ke console server tanpa menggagalkan transaksi. |
| `EMAIL_FROM` | Opsional | Alamat pengirim email (misal `SoleCraft <noreply@solecraft.id>` atau `SoleCraft <onboarding@resend.dev>` saat testing Resend). |
| `BITESHIP_API_KEY` | Opsional (Fallback Zona) | API Key Biteship untuk tarif ongkir real-time. Jika kosong, sistem otomatis menggunakan tabel tarif ongkir berbasis zona provinsi & berat. |

---

## Daftar Script & Pengujian Otomatis

### Script `package.json`

| Script | Perintah | Fungsi |
| :--- | :--- | :--- |
| `npm run dev` | `next dev` | Menjalankan server pengembangan lokal. |
| `npm run build` | `next build` | Membangun bundle produksi teroptimasi. |
| `npm run start` | `next start` | Menjalankan server produksi hasil build. |
| `npm run lint` | `next lint` | Memeriksa aturan ESLint & Next.js. |
| `npm run typecheck` | `tsc --noEmit` | Verifikasi tipe TypeScript penuh tanpa output file. |
| `npm test` | `vitest run` | Menjalankan seluruh automated unit test Vitest. |
| `npm run db:generate` | `prisma generate` | Menghasilkan Prisma Client dari `prisma/schema.prisma`. |
| `npm run db:validate` | `prisma validate` | Memvalidasi sintaks dan relasi skema Prisma. |
| `npm run db:push` | `prisma db push` | Mendorong perubahan skema langsung ke database MySQL lokal. |
| `npm run db:migrate` | `prisma migrate dev` | Membuat dan menerapkan migrasi database development. |
| `npm run db:seed` | `tsx prisma/seed.ts` | Mengisi database dengan data awal SoleCraft. |
| `npm run db:studio` | `prisma studio` | Membuka antarmuka visual Prisma Studio untuk inspeksi MySQL. |

### Cakupan Pengujian Otomatis (`src/__tests__/`)
Menjalankan `npm test` mengeksekusi **8 suite uji (40 test cases)** dengan Vitest:
- `checkout-rules.test.ts` — Validasi area Jabodetabek kurir instan (`isInstantCourierEligible`), kalkulasi ongkir gratis, *state machine* transisi status order admin, dan validasi seluruh kanal `PAYMENT_METHOD_IDS`.
- `order-lifecycle.test.ts` — Idempotensi webhook `settlement` Midtrans, pengembalian stok + kuota voucher + penghapusan `VoucherRedemption` pada `expire`, flag otomatis `needsManualRefund: true` saat admin membatalkan order `PAID`, dan pemblokiran checkout di produksi tanpa `MIDTRANS_SERVER_KEY`.
- `midtrans-signature.test.ts` — Verifikasi signature SHA-512 webhook Midtrans (valid, uppercase, invalid, tampered `gross_amount`, dan kunci kosong).
- `voucher-calc.test.ts` — Kalkulasi diskon persentase + `maxDiscount`, diskon nominal tetap, batas minimal belanja, dan pengecekan kuota.
- `safe-redirect.test.ts` — Pencegahan celah *open redirect* pada `callbackUrl` (`//evil.com`, `https://evil.com`, backslash, dan path relatif aman).
- `url-validation.test.ts` — Validasi protokol `http://`/`https://` pada foto bukti retur & ulasan (menolak `javascript:` dan `data:`).
- `email-html.test.ts` & `email-escape.test.ts` — Proteksi HTML/XSS escaping (`<script>`, `<a href>`, kutipan) dan sanitasi tautan CTA pada template email Resend.

---

## Catatan Deployment Produksi

1. **Migrasi Database Produksi:**
   Jalankan migrasi skema secara aman sebelum atau saat proses deploy:
   ```bash
   npx prisma migrate deploy
   ```
2. **Penjadwalan Cron Kedaluwarsa Order (`vercel.json` & `CRON_SECRET`):**
   - File `vercel.json` sudah mengonfigurasi Vercel Cron untuk memanggil `/api/cron/expire-orders` setiap **5 menit** (`*/5 * * * *`).
   - Wajib setel variabel **`CRON_SECRET`** di *Project Settings → Environment Variables* pada Vercel (Vercel otomatis melampirkan header `Authorization: Bearer <CRON_SECRET>`).
   - Jika deploy di VPS/server mandiri, daftarkan crontab yang memanggil endpoint tersebut setiap 5 menit dengan header `Authorization: Bearer <CRON_SECRET>`.
3. **Konfigurasi Midtrans & Pemblokiran Simulasi Produksi:**
   - Pada `NODE_ENV=production` atau `MIDTRANS_IS_PRODUCTION=true`, **mode simulasi VA lokal diblokir sepenuhnya** — pastikan `MIDTRANS_SERVER_KEY` (dan `MIDTRANS_CLIENT_KEY`) produksi sudah terisi, serta daftarkan URL webhook `https://<domain-anda>/api/webhooks/midtrans` di Midtrans Dashboard.
4. **Rotasi Kredensial & Verifikasi Domain Email:**
   - Jangan pernah menggunakan kunci Sandbox atau `BETTER_AUTH_SECRET` contoh di produksi. Gunakan secret acak baru, setel `SEED_ADMIN_PASSWORD` yang kuat bila menjalankan seed, dan verifikasi domain pengirim pada [Resend Domains](https://resend.com/domains) agar `EMAIL_FROM` dapat mengirim email ke seluruh alamat pembeli.
