"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { signIn } from "@/frontend/lib/auth-client";
import { loginSchema, type LoginInput } from "@/shared/schemas/auth.schema";
import { sanitizeCallbackUrl } from "@/shared/utils/safe-redirect";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { GoogleSignInButton } from "./GoogleSignInButton";

export function LoginForm() {
  const searchParams = useSearchParams();
  const origin =
    typeof window !== "undefined" ? window.location.origin : undefined;
  const callbackUrl = sanitizeCallbackUrl(
    searchParams.get("callbackUrl"),
    origin
  );

  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberMe, setRememberMe] = React.useState(true);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginInput) {
    setServerError(null);

    const { error } = await signIn.email({
      email: values.email,
      password: values.password,
      rememberMe,
      callbackURL: callbackUrl,
    });

    if (error) {
      setServerError(
        error.message ?? "Email atau kata sandi salah. Silakan coba lagi."
      );
      return;
    }

    window.location.assign(callbackUrl);
  }

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="mb-6">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-text-muted uppercase">
          SELAMAT DATANG KEMBALI
        </p>
        <h1 className="mt-2 font-display text-[30px] font-bold leading-tight tracking-[-0.015em] text-foreground">
          Masuk ke SoleCraft
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
          Akses Wishlist tersimpan, alamat pengiriman, dan pelacakan pesanan
          secara real-time.
        </p>
      </div>

      {/* Primary OAuth Button */}
      <GoogleSignInButton callbackURL={callbackUrl} label="Lanjutkan dengan Google" />

      {/* Minimal Horizontal Divider */}
      <div className="my-6 flex items-center" role="separator">
        <div className="flex-1 border-t border-border" />
        <span className="px-4 text-xs text-text-muted">
          atau masuk dengan email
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

      {/* Email & Password Form */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email" className="text-sm font-medium">
            Alamat Email
          </Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="customer@solecraft.id"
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
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password" className="text-sm font-medium">
              Kata Sandi
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            >
              Lupa kata sandi?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi Anda"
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

        <div className="pt-1">
          <label
            htmlFor="remember-me"
            className="inline-flex cursor-pointer items-center gap-2 select-none"
          >
            <input
              id="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded-[3px] border-border accent-primary focus:ring-2 focus:ring-ring focus:ring-offset-1"
            />
            <span className="text-sm text-muted-foreground">
              Ingat saya selama 30 hari
            </span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="group mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-6 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>MEMPROSES...</span>
            </>
          ) : (
            <>
              <span>MASUK</span>
              <ArrowRight
                className="h-4 w-4 stroke-[1.5] transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Baru di SoleCraft?{" "}
        <Link
          href="/register"
          className="font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary-hover"
        >
          Daftar akun baru
        </Link>
      </p>
    </div>
  );
}
