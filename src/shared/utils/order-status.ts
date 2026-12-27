export type OrderStatusValue =
  | "PENDING"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "EXPIRED";

export const ALLOWED_ADMIN_ORDER_TRANSITIONS: Record<
  OrderStatusValue,
  readonly OrderStatusValue[]
> = {
  PENDING: ["PAID", "CANCELLED", "EXPIRED"],
  PAID: ["PROCESSING", "SHIPPED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  EXPIRED: [],
};

export function getAllowedNextOrderStatuses(
  current: OrderStatusValue
): readonly OrderStatusValue[] {
  return ALLOWED_ADMIN_ORDER_TRANSITIONS[current] ?? [];
}

export function canTransitionAdminOrderStatus(
  from: OrderStatusValue,
  to: OrderStatusValue
): boolean {
  if (from === to) return true;
  return ALLOWED_ADMIN_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isTerminalOrderStatus(status: OrderStatusValue): boolean {
  return ALLOWED_ADMIN_ORDER_TRANSITIONS[status].length === 0;
}
