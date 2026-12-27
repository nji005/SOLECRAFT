"use client";

import * as React from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy } from "lucide-react";
import {
  newsletterSchema,
  type NewsletterInput,
} from "@/shared/schemas/newsletter.schema";
import { subscribeNewsletterAction } from "@/app/actions/newsletter.actions";

export function NewsletterBanner() {
  const [subscribed, setSubscribed] = React.useState(false);
  const [alreadySubscribed, setAlreadySubscribed] = React.useState(false);
  const [voucherCode, setVoucherCode] = React.useState("WELCOME150K");
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewsletterInput>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(data: NewsletterInput) {
    setServerError(null);
    const res = await subscribeNewsletterAction(data);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    setAlreadySubscribed(res.alreadySubscribed);
    setVoucherCode(res.voucherCode);
    setSubscribed(true);
  }

  async function copyVoucher() {
    try {
      await navigator.clipboard.writeText(voucherCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <section
      aria-labelledby="newsletter-heading"
      className="w-full border-t border-border bg-surface-accent px-4 py-7 lg:px-0 lg:py-[72px]"
    >
      <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8 lg:px-10 xl:px-12">
        {/* Left 7 Columns (and Full Width on Mobile) */}
        <div className="flex flex-col lg:col-span-7 lg:gap-4">
          <p className="mb-1 text-[11px] font-semibold tracking-widest text-foreground uppercase lg:hidden">
            BERITA &amp; RESTOCK
          </p>

          <h2
            id="newsletter-heading"
            className="mb-1 font-display text-[19px] font-semibold leading-snug text-foreground lg:mb-0 lg:text-[30px] lg:leading-[1.2] lg:tracking-[-0.015em]"
          >
            <span className="lg:hidden">Gabung Daftar Kabar SoleCraft</span>
            <span className="hidden lg:inline">
              Bergabung dengan Komunitas SoleCraft
            </span>
          </h2>

          <p className="mb-4 max-w-lg text-sm leading-relaxed text-foreground text-pretty lg:mb-0 lg:text-[15px] lg:leading-[1.6]">
            <span className="lg:hidden">
              Dapatkan kabar restock ukuran, Steal Deal pilihan, dan kode promo
              WELCOME150K.
            </span>
            <span className="hidden lg:inline">
              Dapatkan kabar mingguan seputar restock ukuran, kurasi Steal Deal,
              dan rilisan terbaru—tanpa spam.
            </span>
          </p>

          {subscribed ? (
            <div className="mt-1 max-w-lg rounded-[6px] border border-border bg-background p-4 lg:mt-2 lg:p-5">
              <div className="flex items-center gap-2 text-badge-ready-fg">
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold">
                  {alreadySubscribed
                    ? "Email Anda sudah terdaftar di newsletter SoleCraft. Gunakan kode selamat datang berikut:"
                    : "Terima kasih telah bergabung! Cek kotak masuk Anda dan gunakan kode promo berikut:"}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-[4px] border border-border bg-background-alt px-3.5 py-2">
                <span className="text-xs font-bold tracking-widest text-primary tabular-nums">
                  {voucherCode}
                </span>
                <button
                  type="button"
                  onClick={copyVoucher}
                  className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-foreground hover:text-primary"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Salin Kode
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="mb-3 flex w-full max-w-lg flex-col gap-2 lg:mb-0 lg:flex-row lg:items-center lg:pt-2"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Alamat email
              </label>
              <input
                id="newsletter-email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
                aria-invalid={Boolean(errors.email || serverError)}
                {...register("email")}
                className="h-11 w-full rounded-[4px] border border-border bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 lg:flex-1 lg:text-[15px]"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[44px] w-full shrink-0 rounded-[4px] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 lg:h-11 lg:w-auto lg:text-[12px] lg:tracking-[0.12em] lg:uppercase"
              >
                {isSubmitting ? "Mengirim..." : "Berlangganan"}
              </button>
            </form>
          )}

          {(errors.email || serverError) && !subscribed && (
            <p role="alert" className="mb-2 text-xs font-medium text-destructive lg:mb-0">
              {errors.email?.message ?? serverError}
            </p>
          )}

          {/* Mobile Centered Caveat Script Accent */}
          <p className="text-center font-editorial text-[20px] leading-[1.2] text-primary lg:hidden">
            Pasangan segar, rilis tenang
          </p>
        </div>

        {/* Desktop Right 5 Columns: 4:3 Sneaker Box Photo + Below-Right Rotated Script */}
        <div className="relative hidden flex-col items-end gap-1 lg:col-span-5 lg:flex">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[8px] border border-border bg-surface">
            <Image
              src="/images/stitch/newsletter-box.webp"
              alt="Kotak sneaker minimalis SoleCraft dengan sentuhan alami"
              fill
              sizes="40vw"
              className="object-cover"
            />
          </div>
          <span className="-rotate-2 pr-2 font-editorial text-[20px] leading-[1.2] text-foreground">
            Rilisan segar, pilihan tenang
          </span>
        </div>
      </div>
    </section>
  );
}
