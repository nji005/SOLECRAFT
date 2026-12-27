import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/frontend/components/auth/LoginForm";
import { Skeleton } from "@/frontend/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke akun SoleCraft untuk belanja sneaker original dan melacak pesanan Anda.",
};

export default function LoginPage() {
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
      <LoginForm />
    </Suspense>
  );
}
