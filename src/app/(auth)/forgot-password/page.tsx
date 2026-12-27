import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/frontend/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi",
  description: "Atur ulang kata sandi akun SoleCraft Footwear Anda.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
