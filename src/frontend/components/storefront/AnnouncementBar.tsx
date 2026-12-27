export function AnnouncementBar() {
  return (
    <div className="w-full border-b border-border bg-background-alt">
      <div className="mx-auto flex h-9 w-full max-w-[1520px] items-center justify-center px-6 sm:justify-between lg:px-10 xl:px-12">
        <p className="truncate text-[12px] font-medium tracking-normal text-muted-foreground">
          Gratis Ongkir untuk Pesanan di Atas Rp 2.000.000
          <span className="mx-2 text-border-strong" aria-hidden="true">
            |
          </span>
          100% Original Terverifikasi Legit Check
        </p>
        <p className="hidden text-[12px] font-medium tracking-normal text-muted-foreground md:block">
          Sneaker Multi-Brand Terkurasi untuk Rotasi Harian Anda
        </p>
      </div>
    </div>
  );
}
