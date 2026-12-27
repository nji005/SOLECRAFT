"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { getServerSession } from "@/server/auth";
import { toggleWishlistSchema } from "@/shared/schemas/wishlist.schema";

export interface ToggleWishlistResult {
  ok: boolean;
  wishlisted: boolean;
  requiresAuth?: boolean;
  error?: string;
}

export async function toggleWishlistAction(
  productId: string
): Promise<ToggleWishlistResult> {
  const parsed = toggleWishlistSchema.safeParse({ productId });
  if (!parsed.success) {
    return { ok: false, wishlisted: false, error: "Invalid product ID" };
  }

  const session = await getServerSession();
  if (!session?.user) {
    return {
      ok: false,
      wishlisted: false,
      requiresAuth: true,
      error: "Please sign in to save sneakers to your wishlist.",
    };
  }

  const userId = session.user.id;
  const existing = await db.wishlist.findUnique({
    where: {
      userId_productId: {
        userId,
        productId: parsed.data.productId,
      },
    },
  });

  if (existing) {
    await db.wishlist.delete({ where: { id: existing.id } });
    revalidatePath("/account/wishlist");
    return { ok: true, wishlisted: false };
  }

  await db.wishlist.create({
    data: {
      userId,
      productId: parsed.data.productId,
    },
  });

  revalidatePath("/account/wishlist");
  return { ok: true, wishlisted: true };
}

export async function getUserWishlistIdsAction(): Promise<string[]> {
  const session = await getServerSession();
  if (!session?.user) return [];

  const rows = await db.wishlist.findMany({
    where: { userId: session.user.id },
    select: { productId: true },
  });

  return rows.map((r) => r.productId);
}
