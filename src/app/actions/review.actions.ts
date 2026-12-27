"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { getServerSession } from "@/server/auth";
import {
  createReviewSchema,
  type CreateReviewInput,
} from "@/shared/schemas/review.schema";

export async function createVerifiedReviewAction(
  input: CreateReviewInput
): Promise<{ ok: boolean; reviewId?: string; error?: string }> {
  const session = await getServerSession();
  if (!session?.user) {
    return {
      ok: false,
      error: "Silakan masuk terlebih dahulu untuk menulis ulasan.",
    };
  }

  const parsed = createReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data ulasan tidak valid.",
    };
  }

  const data = parsed.data;

  // Verify user owns this DELIVERED order and it contains the target productId
  const order = await db.order.findFirst({
    where: {
      id: data.orderId,
      userId: session.user.id,
      status: "DELIVERED",
    },
    include: {
      items: {
        include: {
          variant: { select: { productId: true } },
        },
      },
    },
  });

  if (!order) {
    return {
      ok: false,
      error:
        "Ulasan hanya dapat ditulis untuk pesanan milik Anda yang berstatus Selesai Diterima (DELIVERED).",
    };
  }

  const product = await db.product.findUnique({
    where: { id: data.productId },
    select: { id: true, slug: true, sku: true },
  });

  if (!product) {
    return { ok: false, error: "Produk tidak ditemukan." };
  }

  const orderContainsProduct = order.items.some(
    (item) =>
      item.variant?.productId === product.id || item.sku === product.sku
  );

  if (!orderContainsProduct) {
    return {
      ok: false,
      error: "Produk ini tidak termasuk dalam pesanan tersebut.",
    };
  }

  const existing = await db.review.findUnique({
    where: {
      userId_productId_orderId: {
        userId: session.user.id,
        productId: product.id,
        orderId: order.id,
      },
    },
    select: { id: true },
  });

  if (existing) {
    return {
      ok: false,
      error: "Anda sudah menulis ulasan untuk produk ini pada pesanan ini.",
    };
  }

  const created = await db.review.create({
    data: {
      userId: session.user.id,
      productId: product.id,
      orderId: order.id,
      rating: data.rating,
      comment: data.comment,
      photoUrl: data.photoUrl,
      photoPublicId: data.photoPublicId,
    },
  });

  revalidatePath(`/account/orders/${order.orderCode}`);
  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/products");
  revalidatePath("/");

  return { ok: true, reviewId: created.id };
}
