"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAdminSession } from "@/server/auth";
import {
  adminBrandSchema,
  type AdminBrandInput,
} from "@/shared/schemas/admin-ops.schema";

export async function createBrandAction(
  input: AdminBrandInput
): Promise<{ ok: boolean; brandId?: string; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminBrandSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid brand data.",
    };
  }

  const data = parsed.data;

  const existing = await db.brand.findFirst({
    where: { OR: [{ name: data.name }, { slug: data.slug }] },
    select: { name: true, slug: true },
  });

  if (existing) {
    return {
      ok: false,
      error:
        existing.name.toLowerCase() === data.name.toLowerCase()
          ? `Brand "${data.name}" already exists.`
          : `Brand slug "${data.slug}" is already in use.`,
    };
  }

  const created = await db.brand.create({
    data: {
      name: data.name,
      slug: data.slug,
      logoUrl: data.logoUrl || null,
      description: data.description || null,
      sizeGuideJson: {
        unitNote: data.unitNote,
        fitNotes: data.fitNotes,
        rows: data.rows,
      },
    },
  });

  revalidatePath("/admin/brands");
  revalidatePath("/admin/products");
  revalidatePath("/size-guide");
  revalidatePath("/products");
  revalidatePath("/");

  return { ok: true, brandId: created.id };
}

export async function updateBrandAction(
  brandId: string,
  input: AdminBrandInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminBrandSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid brand data.",
    };
  }

  const data = parsed.data;

  const conflict = await db.brand.findFirst({
    where: {
      id: { not: brandId },
      OR: [{ name: data.name }, { slug: data.slug }],
    },
    select: { name: true, slug: true },
  });

  if (conflict) {
    return {
      ok: false,
      error:
        conflict.name.toLowerCase() === data.name.toLowerCase()
          ? `Brand "${data.name}" already exists.`
          : `Brand slug "${data.slug}" is already in use.`,
    };
  }

  await db.brand.update({
    where: { id: brandId },
    data: {
      name: data.name,
      slug: data.slug,
      logoUrl: data.logoUrl || null,
      description: data.description || null,
      sizeGuideJson: {
        unitNote: data.unitNote,
        fitNotes: data.fitNotes,
        rows: data.rows,
      },
    },
  });

  revalidatePath("/admin/brands");
  revalidatePath("/admin/products");
  revalidatePath("/size-guide");
  revalidatePath("/products");
  revalidatePath("/");

  return { ok: true };
}

export async function deleteBrandAction(
  brandId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const brand = await db.brand.findUnique({
    where: { id: brandId },
    include: { _count: { select: { products: true } } },
  });

  if (!brand) {
    return { ok: false, error: "Brand not found." };
  }

  if (brand._count.products > 0) {
    return {
      ok: false,
      error: `Cannot delete "${brand.name}" because ${brand._count.products} sneaker(s) still belong to it. Reassign those sneakers first.`,
    };
  }

  await db.brand.delete({ where: { id: brandId } });

  revalidatePath("/admin/brands");
  revalidatePath("/size-guide");
  revalidatePath("/products");
  revalidatePath("/");

  return { ok: true };
}
