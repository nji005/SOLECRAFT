"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, MailX } from "lucide-react";
import { unsubscribeNewsletterAction } from "@/app/actions/newsletter.actions";

interface NewsletterUnsubscribeClientProps {
  token: string;
}

export function NewsletterUnsubscribeClient({
  token,
}: NewsletterUnsubscribeClientProps) {
  const [status, setStatus] = React.useState<"idle" | "done" | "error">("idle");
  const [email, setEmail] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleUnsubscribe() {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await unsubscribeNewsletterAction(token);
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(res.error ?? "Gagal berhenti berlangganan.");
        return;
      }
      setEmail(res.email ?? null);
      setStatus("done");
    });
  }

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-[1520px] items-center justify-center px-6 py-16 lg:px-10 xl:px-12">
      <div className="w-full max-w-md rounded-[8px] border border-border bg-background p-8 text-center">
        {status === "done" ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg">
              <CheckCircle2 className="h-6 w-6 stroke-[1.75]" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold text-foreground">
              Berhenti Berlangganan Berhasil
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Alamat email{" "}
              <strong className="text-foreground">{email ?? "Anda"}</strong>{" "}
              telah dihapus dari daftar pengiriman newsletter SoleCraft. Anda
              dapat mendaftar kembali kapan saja di beranda.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase hover:bg-primary-hover"
            >
              Kembali ke Beranda
            </Link>
          </>
        ) : !token || status === "error" ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-badge-deal-border bg-badge-deal-bg text-destructive">
              <AlertCircle className="h-6 w-6 stroke-[1.75]" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold text-foreground">
              Tautan Tidak Valid
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {errorMsg ??
                "Token berhenti berlangganan tidak ditemukan di tautan ini."}
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-[4px] border border-border bg-background-alt px-6 text-xs font-semibold tracking-[0.1em] text-foreground uppercase hover:border-primary"
            >
              Kembali ke Beranda
            </Link>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface text-primary">
              <MailX className="h-6 w-6 stroke-[1.5]" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold text-foreground">
              Berhenti Berlangganan Newsletter?
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Klik tombol di bawah ini untuk berhenti menerima email kabar
              restock dan promo Steal Deal dari SoleCraft.
            </p>
            <button
              type="button"
              disabled={isPending}
              onClick={handleUnsubscribe}
              className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase hover:bg-primary-hover disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Konfirmasi Berhenti Berlangganan</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
