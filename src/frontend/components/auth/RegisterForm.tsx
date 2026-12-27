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
  Mail,
} from "lucide-react";
import { signUp } from "@/frontend/lib/auth-client";
import {
  registerSchema,
  type RegisterInput,
} from "@/shared/schemas/auth.schema";
import { sanitizeCallbackUrl } from "@/shared/utils/safe-redirect";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { GoogleSignInButton } from "./GoogleSignInButton";

export function RegisterForm() {
  const searchParams = useSearchParams();
  const origin =
    typeof window !== "undefined" ? window.location.origin : undefined;
  const callbackUrl = sanitizeCallbackUrl(
    searchParams.get("callbackUrl"),
    origin
  );
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = React.useState<string | null>(
    null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: RegisterInput) {
    setServerError(null);

    const { error } = await signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
      callbackURL: callbackUrl,
    });

    if (error) {
      setServerError(
        error.message ??
          "Pendaftaran gagal. Alamat email ini mungkin sudah terdaftar."
      );
      return;
    }

    setRegisteredEmail(values.email);
  }

  if (registeredEmail) {
    return (
      <div className="flex flex-col rounded-[8px] border border-border bg-background p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg">
          <CheckCircle2 className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-foreground">
          Akun Berhasil Dibuat
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Kami telah mengirimkan tautan verifikasi ke{" "}
          <strong className="font-semibold text-foreground">
            {registeredEmail}
          </strong>
          . Silakan periksa kotak masuk atau folder spam Anda untuk memverifikasi
          alamat email.
        </p>
        <div className="mt-4 flex items-start gap-2.5 rounded-[4px] border border-border bg-background-alt p-3.5 text-xs text-muted-foreground">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Anda sudah bisa langsung menjelajahi katalog dan berbelanja sambil
            menunggu verifikasi email selesai.
          </span>
        </div>
        <button
          type="button"
          onClick={() => window.location.assign(callbackUrl)}
          className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
        >
          <span>Lanjut ke SoleCraft</span>
          <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="mb-6">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-text-muted uppercase">
          BERGABUNG DENGAN SOLECRAFT
        </p>
        <h1 className="mt-2 font-display text-[30px] font-bold leading-tight tracking-[-0.015em] text-foreground">
          Buat Akun Baru
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
          Simpan siluet favorit di Wishlist, kelola alamat pengiriman, dan lacak
          setiap pesanan terverifikasi Legit Check.
        </p>
      </div>

      {/* Primary OAuth Button */}
      <GoogleSignInButton callbackURL={callbackUrl} label="Lanjutkan dengan Google" />

      {/* Minimal Horizontal Divider */}
      <div className="my-6 flex items-center" role="separator">
        <div className="flex-1 border-t border-border" />
        <span className="px-4 text-xs text-text-muted">
          atau daftar dengan email
        </span>
        <div className="flex-1 border-t border-border" />
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-[4px] border border-badge-deal-border bg-badge-deal-bg p-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      {/* Register Form */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="register-name" className="text-sm font-medium">
            Nama lengkap
          </Label>
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Raka Pratama"
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
          {errors.name && (
            <p className="text-xs font-medium text-destructive">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-email" className="text-sm font-medium">
            Alamat email
          </Label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@solecraft.id"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs font-medium text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-password" className="text-sm font-medium">
            Kata sandi
          </Label>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              aria-invalid={Boolean(errors.password)}
              className="pr-11"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 inline-flex items-center justify-center px-3.5 text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs font-medium text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="register-confirm-password"
            className="text-sm font-medium"
          >
            Konfirmasi kata sandi
          </Label>
          <Input
            id="register-confirm-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Masukkan ulang kata sandi Anda"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-xs font-medium text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="group mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>MEMBUAT AKUN...</span>
            </>
          ) : (
            <>
              <span>BUAT AKUN</span>
              <ArrowRight
                className="h-4 w-4 stroke-[1.5] transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary-hover"
        >
          Masuk
        </Link>
      </p>
    </div>
  );
}
