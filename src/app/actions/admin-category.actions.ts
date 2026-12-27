"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAdminSession } from "@/server/auth";
import {
  adminCategorySchema,
  type AdminCategoryInput,
} from "@/shared/schemas/admin-ops.schema";

export async function createCategoryAction(
  input: AdminCategoryInput
): Promise<{ ok: boolean; categoryId?: string; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid category data.",
    };
  }

  const data = parsed.data;
  const existing = await db.category.findUnique({
    where: { slug: data.slug },
    select: { id: true },
  });

  if (existing) {
    return {
      ok: false,
      error: `Category slug "${data.slug}" is already used.`,
    };
  }

  const created = await db.category.create({
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      imageUrl: data.imageUrl || null,
      parentId: data.parentId || null,
    },
  });

  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");

  return { ok: true, categoryId: created.id };
}

export async function updateCategoryAction(
  categoryId: string,
  input: AdminCategoryInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const parsed = adminCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid category data.",
    };
  }

  const data = parsed.data;

  if (data.parentId && data.parentId === categoryId) {
    return { ok: false, error: "A category cannot be its own parent." };
  }

  const conflict = await db.category.findFirst({
    where: {
      id: { not: categoryId },
      slug: data.slug,
    },
    select: { id: true },
  });

  if (conflict) {
    return {
      ok: false,
      error: `Category slug "${data.slug}" is already used.`,
    };
  }

  await db.category.update({
    where: { id: categoryId },
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      imageUrl: data.imageUrl || null,
      parentId: data.parentId || null,
    },
  });

  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");

  return { ok: true };
}

export async function deleteCategoryAction(
  categoryId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Forbidden: Admin access required." };
  }

  const category = await db.category.findUnique({
    where: { id: categoryId },
    include: { _count: { select: { products: true, children: true } } },
  });

  if (!category) {
    return { ok: false, error: "Category not found." };
  }

  if (category._count.products > 0) {
    return {
      ok: false,
      error: `Cannot delete "${category.name}" because ${category._count.products} sneaker(s) are assigned to it.`,
    };
  }

  await db.category.delete({ where: { id: categoryId } });

  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");

  return { ok: true };
}
