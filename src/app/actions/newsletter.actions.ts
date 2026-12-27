"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { sendNewsletterWelcomeEmail } from "@/server/email";
import {
  newsletterSchema,
  type NewsletterInput,
} from "@/shared/schemas/newsletter.schema";

export type SubscribeNewsletterResult =
  | {
      ok: true;
      alreadySubscribed: boolean;
      voucherCode: "WELCOME150K";
    }
  | {
      ok: false;
      error: string;
    };

export async function subscribeNewsletterAction(
  input: NewsletterInput
): Promise<SubscribeNewsletterResult> {
  const parsed = newsletterSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Format email tidak valid.",
    };
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();

  try {
    const existing = await db.newsletterSubscriber.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, isSubscribed: true },
    });

    const subscriber = await db.newsletterSubscriber.upsert({
      where: { email: normalizedEmail },
      update: { isSubscribed: true },
      create: { email: normalizedEmail, isSubscribed: true },
      select: { email: true, unsubscribeToken: true },
    });

    const alreadySubscribed = Boolean(existing?.isSubscribed);
    if (!alreadySubscribed) {
      void sendNewsletterWelcomeEmail({
        to: subscriber.email,
        voucherCode: "WELCOME150K",
        unsubscribeToken: subscriber.unsubscribeToken,
      });
    }

    revalidatePath("/admin/newsletter");

    return {
      ok: true,
      alreadySubscribed,
      voucherCode: "WELCOME150K",
    };
  } catch (error) {
    console.error("[subscribeNewsletterAction] Error:", error);
    return {
      ok: false,
      error: "Gagal menyimpan pendaftaran newsletter. Silakan coba lagi.",
    };
  }
}

export async function unsubscribeNewsletterAction(
  rawToken: string
): Promise<{ ok: boolean; email?: string; error?: string }> {
  const token = rawToken.trim();
  if (!token) {
    return { ok: false, error: "Token berhenti berlangganan tidak valid." };
  }

  const subscriber = await db.newsletterSubscriber.findUnique({
    where: { unsubscribeToken: token },
    select: { id: true, email: true, isSubscribed: true },
  });

  if (!subscriber) {
    return {
      ok: false,
      error: "Tautan berhenti berlangganan tidak ditemukan atau sudah kedaluwarsa.",
    };
  }

  if (subscriber.isSubscribed) {
    await db.newsletterSubscriber.update({
      where: { id: subscriber.id },
      data: { isSubscribed: false },
    });
    revalidatePath("/admin/newsletter");
  }

  return { ok: true, email: subscriber.email };
}
