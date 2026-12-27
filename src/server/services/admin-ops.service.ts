import "server-only";
import { OrderStatus } from "@prisma/client";
import { db } from "@/server/db";
import { parseBrandSizeGuide } from "@/server/services/brand.service";
import type {
  AdminBannerItem,
  AdminBrandItem,
  AdminCategoryItem,
  AdminNewsletterSubscriberItem,
  AdminOrderDetail,
  AdminOrderListItem,
  AdminOrderShippingAddress,
  AdminReturnRequestItem,
  AdminVoucherItem,
  LegitCheckPhoto,
} from "@/shared/types/admin";

export async function getAdminBrandsList(): Promise<AdminBrandItem[]> {
  const brands = await db.brand.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { products: true } },
    },
  });

  return brands.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    logoUrl: b.logoUrl,
    description: b.description,
    productCount: b._count.products,
    sizeGuide: parseBrandSizeGuide(b.sizeGuideJson),
    updatedAt: b.updatedAt.toISOString(),
  }));
}

export async function getAdminCategoriesList(): Promise<AdminCategoryItem[]> {
  const categories = await db.category.findMany({
    orderBy: [{ parentId: "asc" }, { name: "asc" }],
    include: {
      parent: { select: { name: true } },
      _count: { select: { products: true, children: true } },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageUrl: c.imageUrl,
    parentId: c.parentId,
    parentName: c.parent?.name ?? null,
    productCount: c._count.products,
    childCount: c._count.children,
    updatedAt: c.updatedAt.toISOString(),
  }));
}

const VALID_ORDER_STATUSES = new Set<string>([
  "PENDING",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "EXPIRED",
]);

export async function getAdminOrdersList(filters?: {
  status?: string;
  q?: string;
}): Promise<{
  orders: AdminOrderListItem[];
  countsByStatus: Record<string, number>;
}> {
  const q = filters?.q?.trim() ?? "";
  const statusFilter =
    filters?.status && VALID_ORDER_STATUSES.has(filters.status.toUpperCase())
      ? (filters.status.toUpperCase() as OrderStatus)
      : undefined;

  const [ordersRaw, statusGroups] = await Promise.all([
    db.order.findMany({
      where: {
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(q
          ? {
              OR: [
                { orderCode: { contains: q } },
                { trackingNumber: { contains: q } },
                { user: { email: { contains: q } } },
                { user: { name: { contains: q } } },
              ],
            }
          : {}),
      },
      include: {
        user: { select: { name: true, email: true } },
        items: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    db.order.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const countsByStatus: Record<string, number> = { ALL: 0 };
  for (const g of statusGroups) {
    countsByStatus[g.status] = g._count._all;
    countsByStatus.ALL += g._count._all;
  }

  const orders: AdminOrderListItem[] = ordersRaw.map((o) => {
    const first = o.items[0];
    const totalPairs = o.items.reduce((sum, item) => sum + item.quantity, 0);
    const extra = o.items.length > 1 ? ` +${o.items.length - 1} more` : "";
    const itemsSummary = first
      ? `${first.productName} (EU ${first.sizeEu})${extra}`
      : "—";

    return {
      id: o.id,
      orderCode: o.orderCode,
      customerName: o.user.name,
      customerEmail: o.user.email,
      status: o.status,
      subtotal: o.subtotal,
      discountAmount: o.discountAmount,
      shippingCost: o.shippingCost,
      totalAmount: o.totalAmount,
      voucherCode: o.voucherCode,
      paymentType: o.paymentType,
      courier: o.courier,
      trackingNumber: o.trackingNumber,
      itemsCount: totalPairs,
      itemsSummary,
      needsManualRefund: o.needsManualRefund,
      createdAt: o.createdAt.toISOString(),
      paidAt: o.paidAt ? o.paidAt.toISOString() : null,
    };
  });

  return { orders, countsByStatus };
}

export async function getAdminOrderById(
  id: string
): Promise<AdminOrderDetail | null> {
  const o = await db.order.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true } },
      items: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!o) return null;

  const first = o.items[0];
  const totalPairs = o.items.reduce((sum, item) => sum + item.quantity, 0);
  const extra = o.items.length > 1 ? ` +${o.items.length - 1} more` : "";
  const itemsSummary = first
    ? `${first.productName} (EU ${first.sizeEu})${extra}`
    : "—";

  const shippingAddress =
    (o.shippingAddressJson as AdminOrderShippingAddress | null) ?? {};
  const legitCheckPhotos = Array.isArray(o.legitCheckPhotosJson)
    ? (o.legitCheckPhotosJson as unknown as LegitCheckPhoto[])
    : [];

  return {
    id: o.id,
    orderCode: o.orderCode,
    customerName: o.user.name,
    customerEmail: o.user.email,
    status: o.status,
    subtotal: o.subtotal,
    discountAmount: o.discountAmount,
    shippingCost: o.shippingCost,
    totalAmount: o.totalAmount,
    voucherCode: o.voucherCode,
    paymentType: o.paymentType,
    courier: o.courier,
    trackingNumber: o.trackingNumber,
    notes: o.notes,
    midtransTransactionId: o.midtransTransactionId,
    legitCheckNotes: o.legitCheckNotes,
    legitCheckPhotos,
    itemsCount: totalPairs,
    itemsSummary,
    needsManualRefund: o.needsManualRefund,
    createdAt: o.createdAt.toISOString(),
    paidAt: o.paidAt ? o.paidAt.toISOString() : null,
    shippingAddress,
    items: o.items.map((item) => ({
      id: item.id,
      productName: item.productName,
      sku: item.sku,
      sizeEu: item.sizeEu,
      availabilityType: item.availabilityType,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      imageUrl: item.imageUrl,
    })),
  };
}

export async function getAdminVouchersList(): Promise<AdminVoucherItem[]> {
  const vouchers = await db.voucher.findMany({
    orderBy: { createdAt: "desc" },
  });

  return vouchers.map((v) => ({
    id: v.id,
    code: v.code,
    description: v.description,
    discountType: v.discountType,
    discountValue: v.discountValue,
    minPurchase: v.minPurchase,
    maxDiscount: v.maxDiscount,
    quota: v.quota,
    usedCount: v.usedCount,
    startsAt: v.startsAt.toISOString(),
    expiresAt: v.expiresAt.toISOString(),
    isActive: v.isActive,
  }));
}

export async function getAdminBannersList(): Promise<AdminBannerItem[]> {
  const banners = await db.banner.findMany({
    orderBy: [{ placement: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return banners.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    badgeText: b.badgeText,
    ctaLabel: b.ctaLabel,
    ctaHref: b.ctaHref,
    imageUrl: b.imageUrl,
    publicId: b.publicId,
    placement: b.placement,
    sortOrder: b.sortOrder,
    isActive: b.isActive,
  }));
}

export async function getAdminReturnRequestsList(): Promise<
  AdminReturnRequestItem[]
> {
  const rows = await db.returnRequest.findMany({
    include: {
      user: { select: { name: true, email: true } },
      order: {
        select: {
          orderCode: true,
          totalAmount: true,
          items: { take: 2 },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return rows.map((r) => {
    const first = r.order.items[0];
    const extra =
      r.order.items.length > 1 ? ` +${r.order.items.length - 1}` : "";
    const itemsSummary = first
      ? `${first.productName} (EU ${first.sizeEu})${extra}`
      : "—";

    return {
      id: r.id,
      orderId: r.orderId,
      orderCode: r.order.orderCode,
      orderTotal: r.order.totalAmount,
      customerName: r.user.name,
      customerEmail: r.user.email,
      itemsSummary,
      type: r.type,
      reason: r.reason,
      requestedSizeEu: r.requestedSizeEu,
      evidenceImageUrl: r.evidenceImageUrl,
      status: r.status,
      adminNote: r.adminNote,
      createdAt: r.createdAt.toISOString(),
    };
  });
}

export async function getAdminNewsletterSubscribersList(): Promise<
  AdminNewsletterSubscriberItem[]
> {
  const rows = await db.newsletterSubscriber.findMany({
    orderBy: [{ isSubscribed: "desc" }, { createdAt: "desc" }],
    take: 500,
  });

  return rows.map((r) => ({
    id: r.id,
    email: r.email,
    isSubscribed: r.isSubscribed,
    createdAt: r.createdAt.toISOString(),
  }));
}
