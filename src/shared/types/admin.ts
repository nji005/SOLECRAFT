import type {
  ProductImageInput,
  ProductVariantInput,
} from "@/shared/schemas/admin-product.schema";
import type { BrandSizeGuide } from "@/shared/types/size-guide";

export interface DashboardChartPoint {
  dateLabel: string;
  revenue: number;
  orders: number;
}

export interface AdminDashboardMetrics {
  totalRevenuePaid: number;
  paidOrdersCount: number;
  awaitingShipmentCount: number;
  pendingOrdersCount: number;
  pendingRevenueReserved: number;
  lowStockVariantsCount: number;
  lowStockAlerts: Array<{
    variantId: string;
    productId: string;
    productName: string;
    sku: string;
    sizeEu: string;
    stock: number;
    imageUrl: string | null;
  }>;
  recentOrders: Array<{
    id: string;
    orderCode: string;
    customerName: string;
    customerEmail: string;
    itemsSummary: string;
    paymentLabel: string;
    status: string;
    totalAmount: number;
    createdAt: string;
  }>;
  chartSeries: DashboardChartPoint[];
  lastSyncedLabel: string;
}

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  sku: string;
  colorway: string;
  gender: "MEN" | "WOMEN" | "UNISEX" | "KIDS";
  brandName: string;
  categoryName: string;
  imageUrl: string | null;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  minPrice: number;
  maxPrice: number;
  variantCount: number;
  totalStock: number;
  lowStockSizes: number;
  readyCount: number;
  poCount: number;
  updatedAt: string;
}

export interface AdminFormBrandOption {
  id: string;
  name: string;
  slug: string;
}

export interface AdminFormCategoryOption {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
}

export interface AdminProductEditData {
  id: string;
  name: string;
  sku: string;
  slug: string;
  colorway: string;
  gender: "MEN" | "WOMEN" | "UNISEX" | "KIDS";
  description: string;
  brandId: string;
  categoryId: string;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  images: ProductImageInput[];
  variants: ProductVariantInput[];
}

export interface AdminBrandItem {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  description: string | null;
  productCount: number;
  sizeGuide: BrandSizeGuide;
  updatedAt: string;
}

export interface AdminCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  parentName: string | null;
  productCount: number;
  childCount: number;
  updatedAt: string;
}

export interface AdminOrderShippingAddress {
  label?: string;
  recipientName?: string;
  phone?: string;
  streetAddress?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  notes?: string | null;
}

export interface AdminOrderListItem {
  id: string;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  status:
    | "PENDING"
    | "PAID"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | "EXPIRED";
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  voucherCode: string | null;
  paymentType: string | null;
  courier: string | null;
  trackingNumber: string | null;
  itemsCount: number;
  itemsSummary: string;
  needsManualRefund: boolean;
  createdAt: string;
  paidAt: string | null;
}

export interface LegitCheckPhoto {
  url: string;
  publicId: string;
  caption?: string;
}

export interface AdminOrderDetail extends AdminOrderListItem {
  notes: string | null;
  midtransTransactionId: string | null;
  legitCheckNotes: string | null;
  legitCheckPhotos: LegitCheckPhoto[];
  shippingAddress: AdminOrderShippingAddress;
  items: Array<{
    id: string;
    productName: string;
    sku: string;
    sizeEu: string;
    availabilityType: "READY_STOCK" | "PRE_ORDER";
    unitPrice: number;
    quantity: number;
    imageUrl: string | null;
  }>;
}

export interface AdminVoucherItem {
  id: string;
  code: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minPurchase: number;
  maxDiscount: number | null;
  quota: number;
  usedCount: number;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
}

export interface AdminBannerItem {
  id: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  imageUrl: string;
  publicId: string | null;
  placement: string;
  sortOrder: number;
  isActive: boolean;
}

export interface OrderReturnRequestSummary {
  id: string;
  type: "SIZE_EXCHANGE" | "RETURN_REFUND";
  reason: string;
  requestedSizeEu: string | null;
  evidenceImageUrl: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";
  adminNote: string | null;
  createdAt: string;
}

export interface AdminReturnRequestItem extends OrderReturnRequestSummary {
  orderId: string;
  orderCode: string;
  orderTotal: number;
  customerName: string;
  customerEmail: string;
  itemsSummary: string;
}

export interface AdminNewsletterSubscriberItem {
  id: string;
  email: string;
  isSubscribed: boolean;
  createdAt: string;
}
