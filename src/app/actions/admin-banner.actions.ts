"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAdminSession } from "@/server/auth";
import { deleteCloudinaryImage } from "@/server/cloudinary";
import {
  adminBannerSchema,
  type AdminBannerInput,
} from "@/shared/schemas/admin-ops.schema";

export async function createBannerAction(
  input: AdminBannerInput
): Promise<{ ok: boolean; bannerId?: string; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminBannerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid banner data.",
    };
  }

  const data = parsed.data;
  const created = await db.banner.create({
    data: {
      title: data.title,
      subtitle: data.subtitle || null,
      badgeText: data.badgeText || null,
      ctaLabel: data.ctaLabel || null,
      ctaHref: data.ctaHref || null,
      imageUrl: data.imageUrl,
      publicId: data.publicId || null,
      placement: data.placement,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    },
  });

  revalidatePath("/admin/banners");
  revalidatePath("/");

  return { ok: true, bannerId: created.id };
}

export async function updateBannerAction(
  bannerId: string,
  input: AdminBannerInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminBannerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid banner data.",
    };
  }

  const data = parsed.data;
  const existing = await db.banner.findUnique({
    where: { id: bannerId },
    select: { publicId: true },
  });

  if (!existing) {
    return { ok: false, error: "Banner not found." };
  }

  await db.banner.update({
    where: { id: bannerId },
    data: {
      title: data.title,
      subtitle: data.subtitle || null,
      badgeText: data.badgeText || null,
      ctaLabel: data.ctaLabel || null,
      ctaHref: data.ctaHref || null,
      imageUrl: data.imageUrl,
      publicId: data.publicId || null,
      placement: data.placement,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    },
  });

  if (existing.publicId && existing.publicId !== data.publicId) {
    await deleteCloudinaryImage(existing.publicId);
  }

  revalidatePath("/admin/banners");
  revalidatePath("/");

  return { ok: true };
}

export async function toggleBannerActiveAction(
  bannerId: string,
  isActive: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden" };
  }

  await db.banner.update({
    where: { id: bannerId },
    data: { isActive },
  });

  revalidatePath("/admin/banners");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteBannerAction(
  bannerId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden" };
  }

  const existing = await db.banner.findUnique({
    where: { id: bannerId },
    select: { publicId: true },
  });

  if (!existing) {
    return { ok: false, error: "Banner not found." };
  }

  await db.banner.delete({ where: { id: bannerId } });

  if (existing.publicId) {
    await deleteCloudinaryImage(existing.publicId);
  }

  revalidatePath("/admin/banners");
  revalidatePath("/");
  return { ok: true };
}
