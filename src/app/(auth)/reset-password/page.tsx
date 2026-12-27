import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/frontend/components/auth/ResetPasswordForm";
import { Skeleton } from "@/frontend/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Atur Ulang Kata Sandi",
  description: "Buat kata sandi baru untuk akun SoleCraft Footwear Anda.",
};

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
