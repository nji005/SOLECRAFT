import "server-only";
import { db } from "@/server/db";
import { sortVariantsByEuSize } from "@/server/services/variant.service";
import type {
  AdminDashboardMetrics,
  AdminProductEditData,
  AdminProductListItem,
  DashboardChartPoint,
} from "@/shared/types/admin";

export type {
  AdminDashboardMetrics,
  AdminProductEditData,
  AdminProductListItem,
  DashboardChartPoint,
};

export async function getAdminSidebarCounts() {
  const [actionableOrdersCount, lowStockCount] = await Promise.all([
    db.order.count({
      where: { status: { in: ["PENDING", "PAID", "PROCESSING"] } },
    }),
    db.productVariant.count({
      where: { stock: { lte: 2 }, product: { isActive: true } },
    }),
  ]);
  return { actionableOrdersCount, lowStockCount };
}

export async function getAdminDashboardMetrics(
  rangeDays = 30
): Promise<AdminDashboardMetrics> {
  const since = new Date();
  since.setDate(since.getDate() - rangeDays);

  const [
    paidOrders,
    pendingOrders,
    lowStockVariants,
    lowStockCount,
    recentOrdersRaw,
  ] = await Promise.all([
    db.order.findMany({
      where: {
        status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] },
        createdAt: { gte: since },
      },
      select: {
        id: true,
        status: true,
        totalAmount: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    db.order.findMany({
      where: { status: "PENDING" },
      select: { id: true, totalAmount: true },
    }),
    db.productVariant.findMany({
      where: { stock: { lte: 2 }, product: { isActive: true } },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 1,
              select: { url: true },
            },
          },
        },
      },
      orderBy: [{ stock: "asc" }, { updatedAt: "desc" }],
      take: 5,
    }),
    db.productVariant.count({
      where: { stock: { lte: 2 }, product: { isActive: true } },
    }),
    db.order.findMany({
      include: {
        user: { select: { name: true, email: true } },
        items: { take: 2 },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const totalRevenuePaid = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const paidOrdersCount = paidOrders.length;
  const awaitingShipmentCount = paidOrders.filter(
    (o) => o.status === "PAID" || o.status === "PROCESSING"
  ).length;
  const pendingOrdersCount = pendingOrders.length;
  const pendingRevenueReserved = pendingOrders.reduce(
    (sum, o) => sum + o.totalAmount,
    0
  );

  // Build 6 evenly-spaced trend buckets over rangeDays
  const bucketCount = 6;
  const now = new Date();
  const bucketMs = (rangeDays * 24 * 60 * 60 * 1000) / bucketCount;
  const startMs = now.getTime() - rangeDays * 24 * 60 * 60 * 1000;

  const chartSeries: DashboardChartPoint[] = Array.from(
    { length: bucketCount },
    (_, i) => {
      const bucketStart = startMs + i * bucketMs;
      const bucketEnd = bucketStart + bucketMs;
      const bucketDate = new Date(bucketEnd);
      const label = new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
      }).format(bucketDate);

      let revenue = 0;
      let orders = 0;
      for (const o of paidOrders) {
        const ts = o.createdAt.getTime();
        if (ts >= bucketStart && ts <= bucketEnd) {
          revenue += o.totalAmount;
          orders += 1;
        }
      }

      return { dateLabel: label, revenue, orders };
    }
  );

  const lowStockAlerts = lowStockVariants.map((v) => ({
    variantId: v.id,
    productId: v.product.id,
    productName: v.product.name,
    sku: v.product.sku,
    sizeEu: v.sizeEu,
    stock: v.stock,
    imageUrl: v.product.images[0]?.url ?? null,
  }));

  const recentOrders = recentOrdersRaw.map((o) => {
    const first = o.items[0];
    const extraCount = o.items.length > 1 ? ` +${o.items.length - 1}` : "";
    const availTag =
      first?.availabilityType === "PRE_ORDER" ? "PO" : "Ready";
    const itemsSummary = first
      ? `${first.productName} (EU ${first.sizeEu} · ${availTag})${extraCount}`
      : "—";

    const paymentLabel = o.paymentType
      ? o.paymentType.replace(/_/g, " ").toUpperCase()
      : "Midtrans";

    return {
      id: o.id,
      orderCode: o.orderCode,
      customerName: o.user.name,
      customerEmail: o.user.email,
      itemsSummary,
      paymentLabel,
      status: o.status,
      totalAmount: o.totalAmount,
      createdAt: o.createdAt.toISOString(),
    };
  });

  const lastSyncedLabel = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(now);

  return {
    totalRevenuePaid,
    paidOrdersCount,
    awaitingShipmentCount,
    pendingOrdersCount,
    pendingRevenueReserved,
    lowStockVariantsCount: lowStockCount,
    lowStockAlerts,
    recentOrders,
    chartSeries,
    lastSyncedLabel,
  };
}

export async function getAdminProductsList(search?: string) {
  const q = search?.trim() ?? "";

  const products = await db.product.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q } },
            { sku: { contains: q } },
            { colorway: { contains: q } },
            { brand: { name: { contains: q } } },
          ],
        }
      : undefined,
    include: {
      brand: { select: { name: true } },
      category: { select: { name: true } },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { url: true },
      },
      variants: {
        select: {
          id: true,
          price: true,
          stock: true,
          availabilityType: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return products.map((p) => {
    const prices = p.variants.map((v) => v.price);
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    const lowStockSizes = p.variants.filter((v) => v.stock <= 2).length;
    const readyCount = p.variants.filter(
      (v) => v.availabilityType === "READY_STOCK"
    ).length;
    const poCount = p.variants.filter(
      (v) => v.availabilityType === "PRE_ORDER"
    ).length;

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      colorway: p.colorway,
      gender: p.gender,
      brandName: p.brand.name,
      categoryName: p.category.name,
      imageUrl: p.images[0]?.url ?? null,
      isActive: p.isActive,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      minPrice,
      maxPrice,
      variantCount: p.variants.length,
      totalStock,
      lowStockSizes,
      readyCount,
      poCount,
      updatedAt: p.updatedAt.toISOString(),
    };
  });
}

export async function getAdminFormOptions() {
  const [brands, categories] = await Promise.all([
    db.brand.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    db.category.findMany({
      orderBy: [{ parentId: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, parentId: true },
    }),
  ]);

  return { brands, categories };
}

export async function getAdminProductForEdit(id: string) {
  const [product, options] = await Promise.all([
    db.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        variants: true,
      },
    }),
    getAdminFormOptions(),
  ]);

  if (!product) return null;

  return {
    product: {
      id: product.id,
      name: product.name,
      sku: product.sku,
      slug: product.slug,
      colorway: product.colorway,
      gender: product.gender,
      description: product.description,
      brandId: product.brandId,
      categoryId: product.categoryId,
      isActive: product.isActive,
      isFeatured: product.isFeatured,
      isBestSeller: product.isBestSeller,
      images: product.images.map((img) => ({
        id: img.id,
        url: img.url,
        publicId: img.publicId,
        altText: img.altText ?? "",
        sortOrder: img.sortOrder,
        isPrimary: img.isPrimary,
      })),
      variants: sortVariantsByEuSize(product.variants).map((v) => ({
        id: v.id,
        sizeEu: v.sizeEu,
        sizeUs: v.sizeUs,
        sizeUk: v.sizeUk,
        sizeCm: v.sizeCm,
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        stock: v.stock,
        availabilityType: v.availabilityType,
        poEtaDays: v.poEtaDays,
      })),
    },
    ...options,
  };
}
