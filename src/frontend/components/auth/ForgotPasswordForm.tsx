"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/shared/schemas/auth.schema";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";

export function ForgotPasswordForm() {
  const [sent, setSent] = React.useState(false);
  const [submittedEmail, setSubmittedEmail] = React.useState("");
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordInput) {
    setServerError(null);
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/reset-password`
        : "/reset-password";

    try {
      const res = await fetch("/api/auth/request-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email.trim().toLowerCase(),
          redirectTo,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        setServerError(
          body?.message ??
            "Gagal memproses permintaan reset kata sandi. Silakan coba lagi."
        );
        return;
      }

      setSubmittedEmail(values.email.trim().toLowerCase());
      setSent(true);
    } catch {
      setServerError("Terjadi gangguan jaringan. Silakan coba lagi.");
    }
  }

  return (
    <div className="flex flex-col">
      <div className="mb-6">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-text-muted uppercase">
          PEMULIHAN AKUN
        </p>
        <h1 className="mt-2 font-display text-[30px] font-bold leading-tight tracking-[-0.015em] text-foreground">
          Lupa Kata Sandi
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
          Masukkan email yang terdaftar di SoleCraft. Kami akan mengirimkan
          tautan untuk mengatur ulang kata sandi Anda.
        </p>
      </div>

      {sent ? (
        <div className="rounded-[6px] border border-badge-ready-border bg-badge-ready-bg p-5 text-sm text-badge-ready-fg">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Tautan Reset Terkirim</p>
              <p className="mt-1 text-xs leading-relaxed">
                Jika email <strong>{submittedEmail}</strong> terdaftar di
                SoleCraft, silakan periksa kotak masuk atau folder spam Anda
                untuk melanjutkan reset kata sandi.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {serverError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-[4px] border border-badge-deal-border bg-badge-deal-bg p-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-5"
          >
            <div>
              <Label htmlFor="forgot-email">Alamat Email</Label>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="nama@contoh.com"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
              {errors.email && (
                <p role="alert" className="mt-1.5 text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-primary text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>MENGIRIM TAUTAN...</span>
                </>
              ) : (
                <>
                  <span>KIRIM TAUTAN RESET</span>
                  <ArrowRight className="h-4 w-4 stroke-[1.5] transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>
        </>
      )}

      <div className="mt-7 border-t border-border pt-6 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
          <span>Kembali ke Halaman Masuk</span>
        </Link>
      </div>
    </div>
  );
}
