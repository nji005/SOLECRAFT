"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAdminSession } from "@/server/auth";
import { deleteCloudinaryImage } from "@/server/cloudinary";
import {
  adminProductSchema,
  type AdminProductInput,
} from "@/shared/schemas/admin-product.schema";

function buildSkuVariant(productSku: string, sizeEu: string): string {
  const cleanSize = sizeEu.replace(/[^a-zA-Z0-9]/g, "");
  return `${productSku.toUpperCase()}-EU${cleanSize}`;
}

export async function createAdminProductAction(
  input: AdminProductInput
): Promise<{ ok: boolean; productId?: string; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid product data.",
    };
  }

  const data = parsed.data;

  // Check unique SKU & Slug
  const conflict = await db.product.findFirst({
    where: {
      OR: [{ sku: data.sku }, { slug: data.slug }],
    },
    select: { sku: true, slug: true },
  });

  if (conflict) {
    return {
      ok: false,
      error:
        conflict.sku === data.sku
          ? `Style Code / SKU "${data.sku}" is already used by another sneaker.`
          : `URL slug "${data.slug}" is already used by another sneaker.`,
    };
  }

  const normalizedImages = data.images.map((img, idx) => ({
    url: img.url,
    publicId: img.publicId,
    altText: img.altText ?? data.name,
    sortOrder: idx,
    isPrimary:
      data.images.some((i) => i.isPrimary) ? img.isPrimary : idx === 0,
  }));

  const created = await db.product.create({
    data: {
      name: data.name,
      sku: data.sku,
      slug: data.slug,
      colorway: data.colorway,
      gender: data.gender,
      description: data.description,
      brandId: data.brandId,
      categoryId: data.categoryId,
      isActive: data.isActive,
      isFeatured: data.isFeatured,
      isBestSeller: data.isBestSeller,
      images: {
        create: normalizedImages,
      },
      variants: {
        create: data.variants.map((v) => ({
          sizeEu: v.sizeEu,
          sizeUs: v.sizeUs,
          sizeUk: v.sizeUk || v.sizeUs,
          sizeCm: v.sizeCm || "26.5",
          skuVariant: buildSkuVariant(data.sku, v.sizeEu),
          price: v.price,
          compareAtPrice: v.compareAtPrice ?? null,
          stock: v.stock,
          availabilityType: v.availabilityType,
          poEtaDays:
            v.availabilityType === "PRE_ORDER" ? (v.poEtaDays ?? 10) : null,
        })),
      },
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");

  return { ok: true, productId: created.id };
}

export async function updateAdminProductAction(
  productId: string,
  input: AdminProductInput,
  removedPublicIds: string[] = []
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid product data.",
    };
  }

  const data = parsed.data;

  const existing = await db.product.findUnique({
    where: { id: productId },
    include: { variants: true, images: true },
  });

  if (!existing) {
    return { ok: false, error: "Product not found." };
  }

  const conflict = await db.product.findFirst({
    where: {
      id: { not: productId },
      OR: [{ sku: data.sku }, { slug: data.slug }],
    },
    select: { sku: true, slug: true },
  });

  if (conflict) {
    return {
      ok: false,
      error:
        conflict.sku === data.sku
          ? `Style Code / SKU "${data.sku}" is already used.`
          : `URL slug "${data.slug}" is already used.`,
    };
  }

  const normalizedImages = data.images.map((img, idx) => ({
    url: img.url,
    publicId: img.publicId,
    altText: img.altText ?? data.name,
    sortOrder: idx,
    isPrimary:
      data.images.some((i) => i.isPrimary) ? img.isPrimary : idx === 0,
  }));

  await db.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: productId },
      data: {
        name: data.name,
        sku: data.sku,
        slug: data.slug,
        colorway: data.colorway,
        gender: data.gender,
        description: data.description,
        brandId: data.brandId,
        categoryId: data.categoryId,
        isActive: data.isActive,
        isFeatured: data.isFeatured,
        isBestSeller: data.isBestSeller,
      },
    });

    // Replace product images list cleanly
    await tx.productImage.deleteMany({ where: { productId } });
    if (normalizedImages.length > 0) {
      await tx.productImage.createMany({
        data: normalizedImages.map((img) => ({
          productId,
          ...img,
        })),
      });
    }

    // Sync variants: keep existing IDs where matched to preserve OrderItem references
    const incomingIds = new Set(
      data.variants.map((v) => v.id).filter((id): id is string => Boolean(id))
    );
    const toDeleteIds = existing.variants
      .filter((v) => !incomingIds.has(v.id))
      .map((v) => v.id);

    if (toDeleteIds.length > 0) {
      await tx.productVariant.deleteMany({
        where: { id: { in: toDeleteIds } },
      });
    }

    for (const v of data.variants) {
      const variantPayload = {
        sizeEu: v.sizeEu,
        sizeUs: v.sizeUs,
        sizeUk: v.sizeUk || v.sizeUs,
        sizeCm: v.sizeCm || "26.5",
        skuVariant: buildSkuVariant(data.sku, v.sizeEu),
        price: v.price,
        compareAtPrice: v.compareAtPrice ?? null,
        stock: v.stock,
        availabilityType: v.availabilityType,
        poEtaDays:
          v.availabilityType === "PRE_ORDER" ? (v.poEtaDays ?? 10) : null,
      };

      if (v.id && existing.variants.some((ev) => ev.id === v.id)) {
        await tx.productVariant.update({
          where: { id: v.id },
          data: variantPayload,
        });
      } else {
        await tx.productVariant.create({
          data: {
            productId,
            ...variantPayload,
          },
        });
      }
    }
  });

  // Delete removed Cloudinary assets after DB commit
  for (const publicId of removedPublicIds) {
    await deleteCloudinaryImage(publicId);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}/edit`);
  revalidatePath(`/products/${data.slug}`);
  revalidatePath("/products");
  revalidatePath("/");

  return { ok: true };
}

export async function toggleProductActiveAction(
  productId: string,
  isActive: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden" };
  }

  if (isActive) {
    const imageCount = await db.productImage.count({
      where: { productId },
    });
    if (imageCount < 1) {
      return {
        ok: false,
        error:
          "Cannot activate sneaker without at least 1 product photo. Upload a photo first.",
      };
    }
  }

  await db.product.update({
    where: { id: productId },
    data: { isActive },
  });

  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteAdminProductAction(
  productId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden" };
  }

  const product = await db.product.findUnique({
    where: { id: productId },
    include: { images: true },
  });

  if (!product) {
    return { ok: false, error: "Product not found." };
  }

  await db.product.delete({ where: { id: productId } });

  for (const img of product.images) {
    await deleteCloudinaryImage(img.publicId);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");

  return { ok: true };
}
