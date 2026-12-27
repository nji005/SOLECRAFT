export function AnnouncementBar() {
  return (
    <div className="w-full border-b border-border bg-surface-accent lg:bg-background-alt">
      {/* Mobile Compact Announcement Bar (< lg, 32px Warm Linen #EBE6DF) */}
      <div className="flex min-h-8 items-center justify-center px-4 py-1 lg:hidden">
        <p className="text-center text-[11px] font-medium leading-tight text-foreground">
          100% Legit Checked · Gratis Ongkir Min. Rp 2.000.000
        </p>
      </div>

      {/* Desktop Announcement Bar (lg:, unchanged) */}
      <div className="mx-auto hidden h-9 w-full max-w-[1520px] items-center justify-between px-6 lg:flex lg:px-10 xl:px-12">
        <p className="truncate text-[12px] font-medium tracking-normal text-muted-foreground">
          Gratis Ongkir untuk Pesanan di Atas Rp 2.000.000
          <span className="mx-2 text-border-strong" aria-hidden="true">
            |
          </span>
          100% Original Terverifikasi Legit Check
        </p>
        <p className="text-[12px] font-medium tracking-normal text-muted-foreground">
          Sneaker Multi-Brand Terkurasi untuk Rotasi Harian Anda
        </p>
      </div>
    </div>
  );
}
