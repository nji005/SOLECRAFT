"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Search, Truck } from "lucide-react";
import type { AdminOrderListItem } from "@/shared/types/admin";
import { formatIDR } from "@/shared/utils/format-currency";
import { cn } from "@/frontend/lib/utils";

interface AdminOrdersClientProps {
  orders: AdminOrderListItem[];
  countsByStatus: Record<string, number>;
  activeStatus: string;
  initialQuery: string;
}

const STATUS_TABS = [
  { key: "ALL", label: "All Orders" },
  { key: "PENDING", label: "Pending" },
  { key: "PAID", label: "Paid" },
  { key: "PROCESSING", label: "Processing" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
  { key: "EXPIRED", label: "Expired" },
] as const;

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "PAID":
    case "SHIPPED":
    case "DELIVERED":
      return "border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg";
    case "PENDING":
      return "border-badge-po-border bg-badge-po-bg text-badge-po-fg";
    case "PROCESSING":
      return "border-primary/30 bg-surface text-primary";
    case "CANCELLED":
    case "EXPIRED":
      return "border-badge-deal-border bg-badge-deal-bg text-destructive";
    default:
      return "border-border bg-surface text-muted-foreground";
  }
}

export function AdminOrdersClient({
  orders,
  countsByStatus,
  activeStatus,
  initialQuery,
}: AdminOrdersClientProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = React.useState(initialQuery);

  function navigateWithParams(nextStatus: string, nextQuery: string) {
    const params = new URLSearchParams();
    if (nextStatus && nextStatus !== "ALL") params.set("status", nextStatus);
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    const qs = params.toString();
    router.push(qs ? `/admin/orders?${qs}` : "/admin/orders");
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigateWithParams(activeStatus, searchInput);
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Orders &amp; Fulfillment
          </h1>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            {countsByStatus.ALL ?? 0} total orders · Manage Midtrans payment
            confirmations, processing status, couriers &amp; tracking numbers.
          </p>
        </div>
      </header>

      {/* Main Card */}
      <section className="rounded-[8px] border border-border bg-background p-6">
        {/* Status Filter Pills + Search */}
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const count = countsByStatus[tab.key] ?? 0;
              const isActive = activeStatus === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => navigateWithParams(tab.key, searchInput)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background-alt text-muted-foreground hover:border-primary hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums",
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-surface text-foreground"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex w-full gap-2 lg:w-auto"
          >
            <div className="relative flex-1 lg:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-muted-foreground" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Order code, email, or resi..."
                aria-label="Search orders"
                className="h-10 w-full rounded-[4px] border border-border bg-background-alt pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <button
              type="submit"
              className="h-10 shrink-0 rounded-[4px] bg-secondary px-4 text-xs font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              Search
            </button>
          </form>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto rounded-[6px] border border-border">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-background-alt">
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Order Code
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Customer
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Items
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Shipment
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Total (IDR)
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    No orders match your current filter.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition-colors hover:bg-background-alt/60"
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-xs font-bold text-foreground tabular-nums hover:text-primary"
                      >
                        {order.orderCode}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                        {new Intl.DateTimeFormat("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(new Date(order.createdAt))}
                      </p>
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-foreground">
                        {order.customerName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.customerEmail}
                      </p>
                    </td>

                    <td className="max-w-[240px] px-4 py-3.5">
                      <p className="truncate text-xs font-medium text-foreground">
                        {order.itemsSummary}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {order.itemsCount} pair{order.itemsCount === 1 ? "" : "s"}
                        {order.paymentType
                          ? ` · ${order.paymentType.replace(/_/g, " ").toUpperCase()}`
                          : ""}
                      </p>
                    </td>

                    <td className="px-4 py-3.5">
                      {order.trackingNumber ? (
                        <div className="flex items-center gap-1.5 text-xs">
                          <Truck className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span className="font-medium text-foreground tabular-nums">
                            {order.courier ? `${order.courier} · ` : ""}
                            {order.trackingNumber}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Not shipped yet
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                            getStatusBadgeClass(order.status)
                          )}
                        >
                          {order.status}
                        </span>
                        {order.needsManualRefund && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-destructive/40 bg-badge-deal-bg px-2 py-0.5 text-[10px] font-bold text-destructive">
                            <AlertTriangle
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            Manual Refund
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-right text-xs font-bold text-foreground tabular-nums">
                      {formatIDR(order.totalAmount)}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-[4px] border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                      >
                        <span>Manage</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
