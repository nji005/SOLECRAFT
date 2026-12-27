export const PAYMENT_METHOD_IDS = [
  "bca_va",
  "mandiri_bill",
  "bni_va",
  "bri_va",
  "permata_va",
  "qris",
  "gopay",
] as const;

export type PaymentMethodId = (typeof PAYMENT_METHOD_IDS)[number];

export type PaymentMethodGroup = "Virtual Account" | "QRIS & E-Wallet";

export interface PaymentInstructionChannel {
  title: string;
  steps: string[];
}

export interface PaymentMethodDefinition {
  id: PaymentMethodId;
  name: string;
  bankLabel: string;
  badgeText: string;
  group: PaymentMethodGroup;
  subtitle: string;
  instructions: PaymentInstructionChannel[];
}

export const PAYMENT_METHODS: PaymentMethodDefinition[] = [
  {
    id: "bca_va",
    name: "BCA Virtual Account",
    bankLabel: "BCA",
    badgeText: "BCA",
    group: "Virtual Account",
    subtitle: "Verifikasi otomatis via myBCA, m-BCA, KlikBCA, atau ATM BCA",
    instructions: [
      {
        title: "m-BCA (BCA Mobile)",
        steps: [
          "Buka aplikasi BCA Mobile lalu pilih menu m-BCA dan masukkan kode akses.",
          "Pilih menu m-Transfer > BCA Virtual Account.",
          "Masukkan Nomor Virtual Account yang tertera di halaman ini lalu klik OK.",
          "Pastikan nama merchant SoleCraft dan total tagihan sudah sesuai.",
          "Masukkan PIN m-BCA untuk menyelesaikan pembayaran.",
        ],
      },
      {
        title: "myBCA",
        steps: [
          "Masuk ke aplikasi myBCA lalu pilih menu Transfer > Virtual Account.",
          "Masukkan Nomor Virtual Account SoleCraft dan pilih Lanjut.",
          "Periksa detail transaksi dan total nominal pembayaran.",
          "Masukkan PIN myBCA Anda untuk konfirmasi.",
        ],
      },
      {
        title: "ATM BCA",
        steps: [
          "Masukkan kartu ATM BCA dan PIN Anda.",
          "Pilih Transaksi Lainnya > Transfer > Ke Rek BCA Virtual Account.",
          "Masukkan Nomor Virtual Account lalu tekan Benar.",
          "Konfirmasi detail tagihan dan tekan Ya untuk menyelesaikan pembayaran.",
        ],
      },
    ],
  },
  {
    id: "mandiri_bill",
    name: "Mandiri Virtual Account",
    bankLabel: "Mandiri",
    badgeText: "MANDIRI",
    group: "Virtual Account",
    subtitle: "Verifikasi otomatis dengan Kode Perusahaan & Kode Bayar Livin'",
    instructions: [
      {
        title: "Livin' by Mandiri",
        steps: [
          "Buka aplikasi Livin' by Mandiri dan masuk ke akun Anda.",
          "Pilih menu Bayar > cari penyedia jasa menggunakan Kode Perusahaan (Biller Code).",
          "Masukkan Kode Bayar (Bill Key) yang tertera di halaman ini.",
          "Periksa nominal tagihan lalu tekan Lanjut Bayar dan masukkan PIN Livin'.",
        ],
      },
      {
        title: "ATM Mandiri",
        steps: [
          "Masukkan kartu ATM Mandiri dan PIN Anda.",
          "Pilih menu Bayar/Beli > Lainnya > Lainnya > Multi Payment.",
          "Masukkan Kode Perusahaan (Biller Code) lalu tekan Benar.",
          "Masukkan Kode Bayar (Bill Key) lalu tekan Benar.",
          "Konfirmasi total pembayaran dan pilih Ya.",
        ],
      },
    ],
  },
  {
    id: "bni_va",
    name: "BNI Virtual Account",
    bankLabel: "BNI",
    badgeText: "BNI",
    group: "Virtual Account",
    subtitle: "Verifikasi otomatis melalui wondr / BNI Mobile Banking & ATM BNI",
    instructions: [
      {
        title: "BNI Mobile Banking / wondr by BNI",
        steps: [
          "Masuk ke aplikasi BNI Mobile Banking atau wondr by BNI.",
          "Pilih menu Transfer > Virtual Account Billing.",
          "Pilih rekening debet lalu masukkan Nomor Virtual Account yang tertera.",
          "Verifikasi total tagihan lalu masukkan password transaksi / PIN Anda.",
        ],
      },
      {
        title: "ATM BNI",
        steps: [
          "Masukkan kartu ATM BNI dan PIN Anda.",
          "Pilih Menu Lain > Transfer > Dari Rekening Tabungan > Virtual Account Billing.",
          "Masukkan Nomor Virtual Account lalu tekan Benar.",
          "Konfirmasi jumlah tagihan lalu tekan Ya untuk menyelesaikan.",
        ],
      },
    ],
  },
  {
    id: "bri_va",
    name: "BRI Virtual Account (BRIVA)",
    bankLabel: "BRI",
    badgeText: "BRI",
    group: "Virtual Account",
    subtitle: "Verifikasi otomatis melalui aplikasi BRImo & ATM BRI",
    instructions: [
      {
        title: "BRImo (BRI Mobile)",
        steps: [
          "Login ke aplikasi BRImo lalu pilih menu BRIVA.",
          "Pilih Tambah Transaksi Baru dan masukkan Nomor Virtual Account (BRIVA).",
          "Periksa informasi tagihan SoleCraft dan total pembayaran.",
          "Klik Bayar lalu masukkan PIN BRImo Anda.",
        ],
      },
      {
        title: "ATM BRI",
        steps: [
          "Masukkan kartu ATM BRI dan PIN Anda.",
          "Pilih Transaksi Lain > Pembayaran > Lainnya > BRIVA.",
          "Masukkan Nomor BRIVA yang tertera lalu pilih Benar.",
          "Pastikan nominal sesuai lalu tekan Ya untuk konfirmasi.",
        ],
      },
    ],
  },
  {
    id: "permata_va",
    name: "Permata Virtual Account",
    bankLabel: "Permata",
    badgeText: "PERMATA",
    group: "Virtual Account",
    subtitle: "Verifikasi otomatis via PermataME, ATM Permata & jaringan Prima/Bersama",
    instructions: [
      {
        title: "PermataME (Mobile Banking)",
        steps: [
          "Buka aplikasi PermataME lalu pilih menu Bayar Tagihan > Virtual Account.",
          "Masukkan Nomor Virtual Account Permata yang tertera di halaman ini.",
          "Periksa nominal tagihan dan pastikan nama merchant sesuai.",
          "Masukkan kode respon / PIN transaksi untuk menyelesaikan pembayaran.",
        ],
      },
      {
        title: "ATM Permata / Bank Lain (Prima & ATM Bersama)",
        steps: [
          "Pilih menu Transfer ke Bank Lain dan masukkan kode Bank Permata (013) diikuti Nomor Virtual Account.",
          "Masukkan jumlah tagihan persis sesuai Total Pembayaran.",
          "Konfirmasi detail penerima lalu selesaikan transaksi.",
        ],
      },
    ],
  },
  {
    id: "qris",
    name: "QRIS",
    bankLabel: "QRIS",
    badgeText: "QRIS",
    group: "QRIS & E-Wallet",
    subtitle: "Scan dari GoPay, OVO, DANA, ShopeePay, LinkAja, atau Mobile Banking",
    instructions: [
      {
        title: "Scan QRIS via E-Wallet atau Mobile Banking",
        steps: [
          "Buka aplikasi E-Wallet (GoPay, OVO, DANA, ShopeePay) atau Mobile Banking yang mendukung QRIS.",
          "Pilih menu Scan / Bayar QR lalu arahkan kamera ke kode QR di halaman ini (atau unggah gambar QR dari galeri).",
          "Pastikan nama merchant dan total tagihan IDR sudah sesuai.",
          "Konfirmasi pembayaran dengan PIN / biometrik Anda. Status pesanan akan terverifikasi otomatis.",
        ],
      },
    ],
  },
  {
    id: "gopay",
    name: "GoPay",
    bankLabel: "GoPay",
    badgeText: "GOPAY",
    group: "QRIS & E-Wallet",
    subtitle: "Bayar instan dengan scan QR atau buka langsung aplikasi GoPay/Gojek",
    instructions: [
      {
        title: "Aplikasi GoPay / Gojek",
        steps: [
          "Jika menggunakan ponsel, klik tombol 'Buka Aplikasi GoPay' di halaman ini untuk langsung menuju halaman konfirmasi.",
          "Jika menggunakan komputer/laptop, buka aplikasi GoPay/Gojek lalu pilih menu Bayar dan scan kode QR yang ditampilkan.",
          "Periksa nominal tagihan SoleCraft lalu klik Konfirmasi & Bayar.",
          "Masukkan PIN GoPay Anda hingga pembayaran dinyatakan berhasil.",
        ],
      },
    ],
  },
];

export function getPaymentMethodById(
  id: string | null | undefined
): PaymentMethodDefinition | undefined {
  if (!id) return undefined;
  return PAYMENT_METHODS.find((m) => m.id === id);
}

export interface SerializedPaymentOrderItem {
  id: string;
  productName: string;
  sku: string;
  sizeEu: string;
  availabilityType: "READY_STOCK" | "PRE_ORDER";
  unitPrice: number;
  quantity: number;
  imageUrl: string | null;
}

export interface SerializedPaymentOrder {
  id: string;
  orderCode: string;
  status:
    | "PENDING"
    | "PAID"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | "EXPIRED";
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  voucherCode: string | null;
  courier: string | null;
  paymentMethod: string | null;
  paymentBank: string | null;
  paymentType: string | null;
  vaNumber: string | null;
  billerCode: string | null;
  billKey: string | null;
  qrCodeUrl: string | null;
  deeplinkUrl: string | null;
  snapToken: string | null;
  snapClientKey: string | null;
  snapScriptUrl: string | null;
  paymentExpiresAt: string | null;
  paidAt: string | null;
  createdAt: string;
  isLocalSimulation: boolean;
  items: SerializedPaymentOrderItem[];
}
