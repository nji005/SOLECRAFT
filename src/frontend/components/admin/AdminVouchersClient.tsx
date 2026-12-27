"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Loader2,
  Pencil,
  Plus,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import type { AdminVoucherItem } from "@/shared/types/admin";
import {
  createVoucherAction,
  deleteVoucherAction,
  toggleVoucherActiveAction,
  updateVoucherAction,
} from "@/app/actions/admin-voucher.actions";
import { formatIDR } from "@/shared/utils/format-currency";
import { cn } from "@/frontend/lib/utils";

interface AdminVouchersClientProps {
  initialVouchers: AdminVoucherItem[];
}

function toDatetimeLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function getDefaultDateRange() {
  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    start: toDatetimeLocal(now.toISOString()),
    end: toDatetimeLocal(nextMonth.toISOString()),
  };
}

export function AdminVouchersClient({
  initialVouchers,
}: AdminVouchersClientProps) {
  const router = useRouter();
  const [vouchers, setVouchers] = React.useState(initialVouchers);
  const [editingId, setEditingId] = React.useState<string | "NEW">("NEW");

  const defaultDates = React.useMemo(() => getDefaultDateRange(), []);

  const [code, setCode] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [discountType, setDiscountType] = React.useState<
    "PERCENTAGE" | "FIXED"
  >("PERCENTAGE");
  const [discountValue, setDiscountValue] = React.useState(10);
  const [minPurchase, setMinPurchase] = React.useState(1500000);
  const [maxDiscount, setMaxDiscount] = React.useState<string>("300000");
  const [quota, setQuota] = React.useState(100);
  const [startsAt, setStartsAt] = React.useState(defaultDates.start);
  const [expiresAt, setExpiresAt] = React.useState(defaultDates.end);
  const [isActive, setIsActive] = React.useState(true);

  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    setVouchers(initialVouchers);
  }, [initialVouchers]);

  function resetToNew() {
    const fresh = getDefaultDateRange();
    setEditingId("NEW");
    setCode("");
    setDescription("");
    setDiscountType("PERCENTAGE");
    setDiscountValue(10);
    setMinPurchase(1500000);
    setMaxDiscount("300000");
    setQuota(100);
    setStartsAt(fresh.start);
    setExpiresAt(fresh.end);
    setIsActive(true);
    setError(null);
    setSuccessMsg(null);
  }

  function loadVoucher(v: AdminVoucherItem) {
    setEditingId(v.id);
    setCode(v.code);
    setDescription(v.description ?? "");
    setDiscountType(v.discountType);
    setDiscountValue(v.discountValue);
    setMinPurchase(v.minPurchase);
    setMaxDiscount(v.maxDiscount ? String(v.maxDiscount) : "");
    setQuota(v.quota);
    setStartsAt(toDatetimeLocal(v.startsAt));
    setExpiresAt(toDatetimeLocal(v.expiresAt));
    setIsActive(v.isActive);
    setError(null);
    setSuccessMsg(null);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const payload = {
      code,
      description: description || null,
      discountType,
      discountValue: Number(discountValue),
      minPurchase: Number(minPurchase) || 0,
      maxDiscount:
        discountType === "PERCENTAGE" && maxDiscount.trim()
          ? Number.parseInt(maxDiscount, 10)
          : null,
      quota: Number(quota),
      startsAt: new Date(startsAt).toISOString(),
      expiresAt: new Date(expiresAt).toISOString(),
      isActive,
    };

    startTransition(async () => {
      if (editingId === "NEW") {
        const res = await createVoucherAction(payload);
        if (!res.ok) {
          setError(res.error ?? "Failed to create voucher.");
          return;
        }
        setSuccessMsg(`Created voucher "${code.toUpperCase()}".`);
        resetToNew();
        router.refresh();
      } else {
        const res = await updateVoucherAction(editingId, payload);
        if (!res.ok) {
          setError(res.error ?? "Failed to update voucher.");
          return;
        }
        setSuccessMsg(`Updated voucher "${code.toUpperCase()}".`);
        router.refresh();
      }
    });
  }

  function handleToggleActive(v: AdminVoucherItem) {
    const next = !v.isActive;
    setVouchers((prev) =>
      prev.map((item) => (item.id === v.id ? { ...item, isActive: next } : item))
    );
    startTransition(async () => {
      const res = await toggleVoucherActiveAction(v.id, next);
      if (!res.ok) {
        setVouchers((prev) =>
          prev.map((item) =>
            item.id === v.id ? { ...item, isActive: v.isActive } : item
          )
        );
      } else {
        router.refresh();
      }
    });
  }

  function handleDelete(v: AdminVoucherItem) {
    if (!window.confirm(`Delete promo voucher "${v.code}"?`)) return;
    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await deleteVoucherAction(v.id);
      if (!res.ok) {
        setError(res.error ?? "Failed to delete voucher.");
        return;
      }
      if (editingId === v.id) resetToNew();
      setSuccessMsg(`Deleted voucher "${v.code}".`);
      router.refresh();
    });
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Promo Vouchers
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create percentage or fixed IDR promo codes validated securely on the
            server during checkout.
          </p>
        </div>

        <button
          type="button"
          onClick={resetToNew}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[4px] bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4 stroke-[2]" />
          <span>New Voucher</span>
        </button>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left Vouchers Table (7 cols) */}
        <section className="rounded-[8px] border border-border bg-background p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-display text-base font-semibold text-foreground">
              Active &amp; Scheduled Codes
            </h2>
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {vouchers.length} codes
            </span>
          </div>

          <div className="overflow-x-auto rounded-[6px] border border-border">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-background-alt">
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Code
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Discount
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Usage / Quota
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Status
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {vouchers.map((v) => {
                  const expired = new Date(v.expiresAt).getTime() < Date.now();
                  return (
                    <tr
                      key={v.id}
                      className={cn(
                        "transition-colors hover:bg-background-alt/60",
                        editingId === v.id && "bg-background-alt"
                      )}
                    >
                      <td className="px-4 py-3">
                        <p className="text-xs font-bold tracking-wide text-foreground tabular-nums">
                          {v.code}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Min. {formatIDR(v.minPurchase)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">
                        <p className="font-semibold text-foreground">
                          {v.discountType === "PERCENTAGE"
                            ? `${v.discountValue}% OFF`
                            : `${formatIDR(v.discountValue)} OFF`}
                        </p>
                        {v.maxDiscount && (
                          <p className="text-[11px] text-muted-foreground">
                            Cap {formatIDR(v.maxDiscount)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">
                        <p className="font-medium text-foreground">
                          {v.usedCount} / {v.quota}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Exp{" "}
                          {new Intl.DateTimeFormat("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          }).format(new Date(v.expiresAt))}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={v.isActive}
                            onClick={() => handleToggleActive(v)}
                            className={cn(
                              "relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors",
                              v.isActive ? "bg-primary" : "bg-secondary"
                            )}
                          >
                            <span
                              className={cn(
                                "inline-block h-4 w-4 rounded-full bg-background transition-transform",
                                v.isActive ? "translate-x-4" : "translate-x-0"
                              )}
                            />
                          </button>
                          <span
                            className={cn(
                              "text-[11px] font-medium",
                              expired
                                ? "text-destructive"
                                : v.isActive
                                  ? "text-badge-ready-fg"
                                  : "text-muted-foreground"
                            )}
                          >
                            {expired
                              ? "Expired"
                              : v.isActive
                                ? "Active"
                                : "Paused"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => loadVoucher(v)}
                            aria-label={`Edit ${v.code}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground"
                          >
                            <Pencil className="h-3.5 w-3.5 stroke-[1.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(v)}
                            disabled={isPending}
                            aria-label={`Delete ${v.code}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-background text-muted-foreground hover:border-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Create/Edit Form (5 cols) */}
        <section className="rounded-[8px] border border-border bg-background p-6 xl:col-span-5">
          <div className="mb-5 flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Ticket className="h-4 w-4 stroke-[1.5] text-primary" />
              <h2 className="font-display text-base font-semibold text-foreground">
                {editingId === "NEW"
                  ? "Create Promo Voucher"
                  : `Edit Voucher: ${code}`}
              </h2>
            </div>
            {editingId !== "NEW" && (
              <button
                type="button"
                onClick={resetToNew}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[6px] border border-badge-deal-border bg-badge-deal-bg px-3.5 py-2.5 text-xs font-medium text-destructive"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg px-3.5 py-2.5 text-xs font-medium text-badge-ready-fg">
              <Check className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="voucher-code"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Promo Code
                </label>
                <input
                  id="voucher-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.toUpperCase().replace(/\s+/g, ""))
                  }
                  placeholder="SOLECRAFT15"
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm font-semibold text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label
                  htmlFor="voucher-type"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Discount Type
                </label>
                <select
                  id="voucher-type"
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(
                      e.target.value as "PERCENTAGE" | "FIXED"
                    )
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FIXED">Fixed Amount (IDR)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="voucher-value"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  {discountType === "PERCENTAGE"
                    ? "Discount (%)"
                    : "Discount (IDR)"}
                </label>
                <input
                  id="voucher-value"
                  type="number"
                  required
                  min={1}
                  max={discountType === "PERCENTAGE" ? 100 : undefined}
                  value={discountValue}
                  onChange={(e) =>
                    setDiscountValue(Number.parseInt(e.target.value || "0", 10))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label
                  htmlFor="voucher-min"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Min. Purchase (IDR)
                </label>
                <input
                  id="voucher-min"
                  type="number"
                  min={0}
                  step={10000}
                  value={minPurchase}
                  onChange={(e) =>
                    setMinPurchase(Number.parseInt(e.target.value || "0", 10))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="voucher-cap"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Max Discount Cap (IDR)
                </label>
                <input
                  id="voucher-cap"
                  type="number"
                  disabled={discountType !== "PERCENTAGE"}
                  placeholder={
                    discountType === "PERCENTAGE" ? "e.g. 300000" : "N/A"
                  }
                  value={discountType === "PERCENTAGE" ? maxDiscount : ""}
                  onChange={(e) => setMaxDiscount(e.target.value)}
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring disabled:bg-background-alt disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="voucher-quota"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Redemption Quota
                </label>
                <input
                  id="voucher-quota"
                  type="number"
                  required
                  min={1}
                  value={quota}
                  onChange={(e) =>
                    setQuota(Number.parseInt(e.target.value || "1", 10))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="voucher-start"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Starts At
                </label>
                <input
                  id="voucher-start"
                  type="datetime-local"
                  required
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-xs text-foreground tabular-nums focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="voucher-end"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Expires At
                </label>
                <input
                  id="voucher-end"
                  type="datetime-local"
                  required
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-xs text-foreground tabular-nums focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="voucher-desc"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Description
              </label>
              <input
                id="voucher-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. 10% off orders above Rp 1.500.000 (max Rp 300.000)"
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="flex items-center justify-between rounded-[6px] border border-border bg-background-alt px-3.5 py-2.5">
              <span className="text-xs font-medium text-foreground">
                Active for Checkout Redemption
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((v) => !v)}
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors",
                  isActive ? "bg-primary" : "bg-secondary"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-5 w-5 rounded-full bg-background transition-transform",
                    isActive ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {editingId === "NEW" ? "Create Voucher" : "Save Voucher"}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
