import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/frontend/components/auth/RegisterForm";
import { Skeleton } from "@/frontend/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Daftar Akun",
  description: "Buat akun SoleCraft untuk berbelanja sneaker 100% original dan menyimpan wishlist Anda.",
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
