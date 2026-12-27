"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { getServerSession } from "@/server/auth";
import {
  addressSchema,
  updateAddressSchema,
  type AddressInput,
  type UpdateAddressInput,
} from "@/shared/schemas/address.schema";

export interface SavedAddressItem {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  streetAddress: string;
  city: string;
  province: string;
  postalCode: string;
  notes: string | null;
  isDefault: boolean;
}

export async function createAddressAction(input: AddressInput): Promise<{
  ok: boolean;
  address?: SavedAddressItem;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { ok: false, error: "Please sign in to save an address." };
  }

  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid address details.",
    };
  }

  const userId = session.user.id;
  const existingCount = await db.address.count({ where: { userId } });
  const shouldBeDefault = parsed.data.isDefault || existingCount === 0;

  const created = await db.$transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: {
        userId,
        label: parsed.data.label,
        recipientName: parsed.data.recipientName,
        phone: parsed.data.phone,
        streetAddress: parsed.data.streetAddress,
        city: parsed.data.city,
        province: parsed.data.province,
        postalCode: parsed.data.postalCode,
        notes: parsed.data.notes || null,
        isDefault: shouldBeDefault,
      },
    });
  });

  revalidatePath("/checkout");
  revalidatePath("/account");

  return {
    ok: true,
    address: {
      id: created.id,
      label: created.label,
      recipientName: created.recipientName,
      phone: created.phone,
      streetAddress: created.streetAddress,
      city: created.city,
      province: created.province,
      postalCode: created.postalCode,
      notes: created.notes,
      isDefault: created.isDefault,
    },
  };
}

export async function updateAddressAction(input: UpdateAddressInput): Promise<{
  ok: boolean;
  address?: SavedAddressItem;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = updateAddressSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid address details.",
    };
  }

  const userId = session.user.id;
  const existing = await db.address.findFirst({
    where: { id: parsed.data.id, userId },
  });

  if (!existing) {
    return { ok: false, error: "Address not found." };
  }

  const updated = await db.$transaction(async (tx) => {
    if (parsed.data.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.update({
      where: { id: existing.id },
      data: {
        label: parsed.data.label,
        recipientName: parsed.data.recipientName,
        phone: parsed.data.phone,
        streetAddress: parsed.data.streetAddress,
        city: parsed.data.city,
        province: parsed.data.province,
        postalCode: parsed.data.postalCode,
        notes: parsed.data.notes || null,
        isDefault: parsed.data.isDefault ?? existing.isDefault,
      },
    });
  });

  revalidatePath("/checkout");
  revalidatePath("/account");

  return {
    ok: true,
    address: {
      id: updated.id,
      label: updated.label,
      recipientName: updated.recipientName,
      phone: updated.phone,
      streetAddress: updated.streetAddress,
      city: updated.city,
      province: updated.province,
      postalCode: updated.postalCode,
      notes: updated.notes,
      isDefault: updated.isDefault,
    },
  };
}

export async function setDefaultAddressAction(addressId: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) return { ok: false, error: "Unauthorized" };

  const existing = await db.address.findFirst({
    where: { id: addressId, userId: session.user.id },
  });
  if (!existing) return { ok: false, error: "Address not found." };

  await db.$transaction([
    db.address.updateMany({
      where: { userId: session.user.id, isDefault: true },
      data: { isDefault: false },
    }),
    db.address.update({
      where: { id: existing.id },
      data: { isDefault: true },
    }),
  ]);

  revalidatePath("/checkout");
  revalidatePath("/account");
  return { ok: true };
}

export async function deleteAddressAction(addressId: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) return { ok: false, error: "Unauthorized" };

  const existing = await db.address.findFirst({
    where: { id: addressId, userId: session.user.id },
  });
  if (!existing) return { ok: false, error: "Address not found." };

  await db.address.delete({ where: { id: existing.id } });

  if (existing.isDefault) {
    const fallback = await db.address.findFirst({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    });
    if (fallback) {
      await db.address.update({
        where: { id: fallback.id },
        data: { isDefault: true },
      });
    }
  }

  revalidatePath("/checkout");
  revalidatePath("/account");
  return { ok: true };
}

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone: z.string().trim().max(24).optional().or(z.literal("")),
});

export async function updateProfileAction(input: {
  name: string;
  phone?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession();
  if (!session?.user) return { ok: false, error: "Unauthorized" };

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid profile data.",
    };
  }

  await db.user.update({
    where: { id: session.user.id },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone || null,
    },
  });

  revalidatePath("/account");
  return { ok: true };
}
