"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  React.useEffect(() => {
    console.error("[SoleCraft Error Boundary]", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] w-full items-center bg-background-alt">
      <div className="mx-auto w-full max-w-[1520px] px-6 py-20 lg:px-10 xl:px-12">
        <div className="mx-auto max-w-xl rounded-[8px] border border-border bg-background p-8 text-center sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-badge-deal-border bg-badge-deal-bg text-destructive">
            <AlertTriangle className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
          </div>

          <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Terjadi Kendala Sementara
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Kami tidak dapat memuat halaman ini saat ini. Silakan coba muat
            ulang atau kembali ke beranda SoleCraft.
          </p>

          {error.digest && (
            <p className="mt-3 text-[11px] text-muted-foreground tabular-nums">
              Ref ID: {error.digest}
            </p>
          )}

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover sm:w-auto"
            >
              <RotateCcw className="h-4 w-4 stroke-[1.5]" />
              <span>Coba Lagi</span>
            </button>
            <Link
              href="/"
              className="inline-flex h-11 w-full items-center justify-center rounded-[4px] border border-border bg-background px-6 text-xs font-semibold tracking-[0.12em] text-foreground uppercase transition-colors hover:border-primary sm:w-auto"
            >
              Ke Beranda
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
