"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Clock,
  Plus,
  Search,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import type { AdminDashboardMetrics } from "@/shared/types/admin";
import { formatIDR } from "@/shared/utils/format-currency";
import { SneakerImage } from "@/frontend/components/storefront/SneakerImage";
import { cn } from "@/frontend/lib/utils";

interface AdminDashboardClientProps {
  metrics: AdminDashboardMetrics;
  selectedDays: number;
}

function getOrderStatusStyle(status: string): string {
  switch (status) {
    case "PAID":
    case "SHIPPED":
      return "text-badge-ready-fg";
    case "PENDING":
      return "text-badge-po-fg";
    case "PROCESSING":
      return "text-primary";
    case "CANCELLED":
    case "EXPIRED":
      return "text-destructive";
    default:
      return "text-foreground";
  }
}

function formatAxisAmount(val: number): string {
  if (val >= 1_000_000) {
    return `Rp ${(val / 1_000_000).toFixed(val >= 10_000_000 ? 0 : 1)}M`;
  }
  if (val >= 1_000) {
    return `Rp ${Math.round(val / 1_000)}K`;
  }
  return String(val);
}

export function AdminDashboardClient({
  metrics,
  selectedDays,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [chartMetric, setChartMetric] = React.useState<"revenue" | "orders">(
    "revenue"
  );
  const [orderSearch, setOrderSearch] = React.useState("");

  const filteredOrders = React.useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return metrics.recentOrders;
    return metrics.recentOrders.filter(
      (o) =>
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.itemsSummary.toLowerCase().includes(q)
    );
  }, [metrics.recentOrders, orderSearch]);

  // Build SVG coordinates from live chartSeries
  const chartData = React.useMemo(() => {
    const series = metrics.chartSeries;
    const rawValues = series.map((pt) =>
      chartMetric === "revenue" ? pt.revenue : pt.orders
    );
    const peak = Math.max(...rawValues, chartMetric === "revenue" ? 3_000_000 : 3);
    const niceMax =
      chartMetric === "revenue"
        ? Math.ceil(peak / 3_000_000) * 3_000_000
        : Math.ceil(peak / 3) * 3;

    const leftX = 54;
    const rightX = 668;
    const topY = 20;
    const bottomY = 170;
    const spanX = rightX - leftX;
    const spanY = bottomY - topY;

    const points = series.map((pt, idx) => {
      const value = chartMetric === "revenue" ? pt.revenue : pt.orders;
      const x =
        series.length > 1
          ? leftX + (idx / (series.length - 1)) * spanX
          : leftX + spanX / 2;
      const y = bottomY - (value / niceMax) * spanY;
      return { x, y, label: pt.dateLabel, value };
    });

    // Smooth cubic bezier path
    let lineD = "";
    points.forEach((p, idx) => {
      if (idx === 0) {
        lineD += `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      } else {
        const prev = points[idx - 1];
        const midX = ((prev.x + p.x) / 2).toFixed(1);
        lineD += ` C ${midX} ${prev.y.toFixed(1)}, ${midX} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }
    });

    const areaD =
      points.length > 0
        ? `${lineD} L ${points[points.length - 1].x.toFixed(1)} ${bottomY} L ${points[0].x.toFixed(1)} ${bottomY} Z`
        : "";

    const yTop =
      chartMetric === "revenue"
        ? formatAxisAmount(niceMax)
        : `${niceMax}`;
    const yMid1 =
      chartMetric === "revenue"
        ? formatAxisAmount(Math.round((niceMax * 2) / 3))
        : `${Math.round((niceMax * 2) / 3)}`;
    const yMid2 =
      chartMetric === "revenue"
        ? formatAxisAmount(Math.round(niceMax / 3))
        : `${Math.round(niceMax / 3)}`;

    return { points, lineD, areaD, yTop, yMid1, yMid2 };
  }, [metrics.chartSeries, chartMetric]);

  return (
    <main className="flex flex-1 flex-col gap-6 p-6 lg:p-8">
      {/* Top Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Last synced with MySQL &amp; Midtrans · {metrics.lastSyncedLabel}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative inline-flex items-center">
            <Calendar
              className="pointer-events-none absolute left-3 h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
            <select
              aria-label="Select date range"
              value={selectedDays}
              onChange={(e) =>
                router.push(`/admin?days=${encodeURIComponent(e.target.value)}`)
              }
              className="h-10 rounded-[4px] border border-border bg-background pr-8 pl-9 text-sm font-medium text-foreground transition-colors hover:border-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>
          </div>

          <Link
            href="/admin/products/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-[4px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            <span>Add Sneaker</span>
          </Link>
        </div>
      </header>

      {/* Row 1: 4-Column KPI Stat Cards */}
      <section
        aria-label="Key performance metrics"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        {/* KPI 1: Total Revenue (Paid) */}
        <article className="flex flex-col justify-between gap-4 rounded-[8px] border border-border bg-background p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Total Revenue (Paid)
            </p>
            <Wallet
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-foreground tabular-nums">
              {formatIDR(metrics.totalRevenuePaid)}
            </p>
            <p className="mt-1 text-xs font-medium text-badge-ready-fg">
              Settled in last {selectedDays} days
            </p>
          </div>
        </article>

        {/* KPI 2: Paid Orders */}
        <article className="flex flex-col justify-between gap-4 rounded-[8px] border border-border bg-background p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Paid Orders
            </p>
            <ShoppingBag
              className="h-4 w-4 stroke-[1.5] text-muted-foreground"
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-foreground tabular-nums">
              {metrics.paidOrdersCount} Orders
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {metrics.awaitingShipmentCount} awaiting shipment
            </p>
          </div>
        </article>

        {/* KPI 3: Pending Midtrans */}
        <article className="flex flex-col justify-between gap-4 rounded-[8px] border border-border bg-background p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Pending Midtrans
            </p>
            <Clock
              className="h-4 w-4 stroke-[1.5] text-badge-po-fg"
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-foreground tabular-nums">
              {metrics.pendingOrdersCount} Orders
            </p>
            <p className="mt-1 text-xs font-medium text-badge-po-fg tabular-nums">
              {formatIDR(metrics.pendingRevenueReserved)} reserved
            </p>
          </div>
        </article>

        {/* KPI 4: Low Stock Variants */}
        <article className="flex flex-col justify-between gap-4 rounded-[8px] border border-border bg-background p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Low Stock Variants
            </p>
            <AlertTriangle
              className="h-4 w-4 stroke-[1.5] text-destructive"
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-foreground tabular-nums">
              {metrics.lowStockVariantsCount} Sizes
            </p>
            <p className="mt-1 text-xs font-medium text-destructive">
              Stock ≤ 2 pairs
            </p>
          </div>
        </article>
      </section>

      {/* Row 2: Asymmetric 2-Column Data Grid (8 cols / 4 cols) */}
      <section
        aria-label="Revenue trend and stock alerts"
        className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12"
      >
        {/* Left Card: Revenue & Order Volume Chart */}
        <article className="flex flex-col justify-between rounded-[8px] border border-border bg-background p-6 xl:col-span-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-foreground">
                Revenue &amp; Order Volume
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Settled Midtrans transactions (Last {selectedDays} days)
              </p>
            </div>
            <div
              role="group"
              aria-label="Chart metric toggle"
              className="inline-flex items-center rounded-[4px] border border-border bg-background-alt p-1"
            >
              <button
                type="button"
                onClick={() => setChartMetric("revenue")}
                className={cn(
                  "rounded-[4px] px-3 py-1 text-xs transition-colors",
                  chartMetric === "revenue"
                    ? "border border-border bg-background font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground"
                )}
              >
                Revenue (IDR)
              </button>
              <button
                type="button"
                onClick={() => setChartMetric("orders")}
                className={cn(
                  "rounded-[4px] px-3 py-1 text-xs transition-colors",
                  chartMetric === "orders"
                    ? "border border-border bg-background font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground"
                )}
              >
                Orders
              </button>
            </div>
          </div>

          {/* Minimalist Stitch SVG Area/Line Chart */}
          <div className="w-full">
            <svg
              viewBox="0 0 680 220"
              className="h-56 w-full overflow-visible"
              role="img"
              aria-label={`SoleCraft ${chartMetric} trend chart`}
            >
              <defs>
                <linearGradient id="walnutAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6E543E" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#6E543E" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Dashed Gridlines */}
              <line
                x1="54"
                y1="20"
                x2="668"
                y2="20"
                stroke="#E8E3DC"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <line
                x1="54"
                y1="70"
                x2="668"
                y2="70"
                stroke="#E8E3DC"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <line
                x1="54"
                y1="120"
                x2="668"
                y2="120"
                stroke="#E8E3DC"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <line
                x1="54"
                y1="170"
                x2="668"
                y2="170"
                stroke="#E8E3DC"
                strokeWidth="1"
              />

              {/* Y-Axis Labels */}
              <text
                x="46"
                y="24"
                textAnchor="end"
                fill="#6E6963"
                fontSize="11"
              >
                {chartData.yTop}
              </text>
              <text
                x="46"
                y="74"
                textAnchor="end"
                fill="#6E6963"
                fontSize="11"
              >
                {chartData.yMid1}
              </text>
              <text
                x="46"
                y="124"
                textAnchor="end"
                fill="#6E6963"
                fontSize="11"
              >
                {chartData.yMid2}
              </text>
              <text
                x="46"
                y="174"
                textAnchor="end"
                fill="#6E6963"
                fontSize="11"
              >
                0
              </text>

              {/* Area & Stroke */}
              {chartData.areaD && (
                <path d={chartData.areaD} fill="url(#walnutAreaFill)" />
              )}
              {chartData.lineD && (
                <path
                  d={chartData.lineD}
                  fill="none"
                  stroke="#6E543E"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data Points & X-Axis Labels */}
              {chartData.points.map((pt, idx) => {
                const isLast = idx === chartData.points.length - 1;
                return (
                  <g key={`${pt.label}-${idx}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isLast ? 4 : 3.5}
                      fill={isLast ? "#6E543E" : "#FFFFFF"}
                      stroke={isLast ? "#FFFFFF" : "#6E543E"}
                      strokeWidth="2"
                    >
                      <title>
                        {pt.label}:{" "}
                        {chartMetric === "revenue"
                          ? formatIDR(pt.value)
                          : `${pt.value} orders`}
                      </title>
                    </circle>
                    <text
                      x={pt.x}
                      y="196"
                      textAnchor={
                        idx === 0
                          ? "start"
                          : isLast
                            ? "end"
                            : "middle"
                      }
                      fill="#6E6963"
                      fontSize="11"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </article>

        {/* Right Card: Low-Stock Size Alerts */}
        <article className="flex flex-col rounded-[8px] border border-border bg-background p-6 xl:col-span-4">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
            <h2 className="font-display text-base font-semibold text-foreground">
              Low-Stock Size Alerts
            </h2>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover"
            >
              <span>Manage</span>
              <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
            </Link>
          </div>

          {metrics.lowStockAlerts.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-10 text-center text-xs text-muted-foreground">
              All active sneaker sizes have healthy stock (&gt; 2 pairs).
            </div>
          ) : (
            <ul className="flex flex-1 flex-col divide-y divide-border">
              {metrics.lowStockAlerts.map((alert) => (
                <li key={alert.variantId} className="py-2.5">
                  <Link
                    href={`/admin/products/${alert.productId}/edit`}
                    className="flex items-center justify-between gap-3 rounded-[4px] transition-colors hover:bg-background-alt/60"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[4px] border border-border bg-surface">
                        <SneakerImage
                          src={alert.imageUrl}
                          alt={alert.productName}
                          sku={alert.sku}
                          sizes="40px"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {alert.productName}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {alert.sku}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="rounded-[4px] border border-border bg-surface px-2 py-0.5 text-xs font-medium text-foreground tabular-nums">
                        EU {alert.sizeEu}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-semibold tabular-nums",
                          alert.stock <= 1
                            ? "text-destructive"
                            : "text-badge-po-fg"
                        )}
                      >
                        {alert.stock} left
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      {/* Row 3: Full-Width Recent Orders Table Card */}
      <section
        aria-label="Recent Orders"
        className="overflow-hidden rounded-[8px] border border-border bg-background"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 className="font-display text-base font-semibold text-foreground">
            Recent Orders
          </h2>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <label htmlFor="admin-order-search" className="sr-only">
                Search order code or customer
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="admin-order-search"
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order code or email..."
                className="h-9 w-64 rounded-[4px] border border-border bg-background-alt pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover"
            >
              <span>View All Orders</span>
              <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-background-alt">
                <th className="px-6 py-3 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Order Code
                </th>
                <th className="px-6 py-3 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Customer
                </th>
                <th className="px-6 py-3 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Items
                </th>
                <th className="px-6 py-3 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Payment
                </th>
                <th className="px-6 py-3 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Total
                </th>
                <th className="px-6 py-3 text-right text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-10 text-center text-sm text-muted-foreground"
                  >
                    No orders found yet. Orders placed via Checkout will appear
                    here automatically.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition-colors duration-150 hover:bg-background-alt"
                  >
                    <td className="px-6 py-4 text-sm font-semibold text-foreground tabular-nums">
                      {order.orderCode}
                    </td>
                    <td className="px-6 py-4 text-sm text-foreground">
                      {order.customerName}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {order.itemsSummary}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {order.paymentLabel}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-semibold",
                          getOrderStatusStyle(order.status)
                        )}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-sm font-semibold text-foreground tabular-nums">
                      {formatIDR(order.totalAmount)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href="/admin/orders"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover"
                      >
                        <span>Manage</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 stroke-[1.5]"
                          aria-hidden="true"
                        />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
