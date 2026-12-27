"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/shared/schemas/auth.schema";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const urlError = searchParams.get("error");

  const [showPassword, setShowPassword] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(
    urlError
      ? "Tautan reset kata sandi tidak valid atau telah kedaluwarsa."
      : null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetPasswordInput) {
    setServerError(null);
    if (!token) {
      setServerError(
        "Token reset tidak ditemukan. Silakan ajukan tautan reset baru."
      );
      return;
    }

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newPassword: values.newPassword,
          token,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        setServerError(
          body?.message ??
            "Gagal mengatur ulang kata sandi. Token mungkin sudah kedaluwarsa."
        );
        return;
      }

      setDone(true);
    } catch {
      setServerError("Terjadi gangguan jaringan. Silakan coba lagi.");
    }
  }

  return (
    <div className="flex flex-col">
      <div className="mb-6">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-text-muted uppercase">
          KEAMANAN AKUN
        </p>
        <h1 className="mt-2 font-display text-[30px] font-bold leading-tight tracking-[-0.015em] text-foreground">
          Buat Kata Sandi Baru
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
          Masukkan kata sandi baru minimal 8 karakter untuk mengamankan akun
          SoleCraft Anda.
        </p>
      </div>

      {done ? (
        <div className="flex flex-col gap-5">
          <div className="rounded-[6px] border border-badge-ready-border bg-badge-ready-bg p-5 text-sm text-badge-ready-fg">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Kata Sandi Berhasil Diperbarui</p>
                <p className="mt-1 text-xs leading-relaxed">
                  Silakan masuk kembali menggunakan kata sandi baru Anda.
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/login"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-primary text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase hover:bg-primary-hover"
          >
            <span>MASUK SEKARANG</span>
            <ArrowRight className="h-4 w-4 stroke-[1.5]" />
          </Link>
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

          {!token ? (
            <Link
              href="/forgot-password"
              className="inline-flex h-11 w-full items-center justify-center rounded-[4px] bg-primary text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase hover:bg-primary-hover"
            >
              AJUKAN TAUTAN RESET BARU
            </Link>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="flex flex-col gap-5"
            >
              <div>
                <Label htmlFor="reset-password">Kata Sandi Baru</Label>
                <div className="relative">
                  <Input
                    id="reset-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimal 8 karakter"
                    className="pr-11"
                    aria-invalid={Boolean(errors.newPassword)}
                    {...register("newPassword")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 stroke-[1.5]" />
                    ) : (
                      <Eye className="h-4 w-4 stroke-[1.5]" />
                    )}
                  </button>
                </div>
                {errors.newPassword && (
                  <p role="alert" className="mt-1.5 text-xs text-destructive">
                    {errors.newPassword.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="reset-confirm">Konfirmasi Kata Sandi Baru</Label>
                <Input
                  id="reset-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi baru"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  {...register("confirmPassword")}
                />
                {errors.confirmPassword && (
                  <p role="alert" className="mt-1.5 text-xs text-destructive">
                    {errors.confirmPassword.message}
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
                    <span>MENYIMPAN...</span>
                  </>
                ) : (
                  <>
                    <span>SIMPAN KATA SANDI BARU</span>
                    <ArrowRight className="h-4 w-4 stroke-[1.5]" />
                  </>
                )}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
