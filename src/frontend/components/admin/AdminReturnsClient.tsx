"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import type { AdminReturnRequestItem } from "@/shared/types/admin";
import { updateAdminReturnAction } from "@/app/actions/admin-return.actions";
import { formatIDR } from "@/shared/utils/format-currency";
import { cn } from "@/frontend/lib/utils";

interface AdminReturnsClientProps {
  initialRequests: AdminReturnRequestItem[];
}

const STATUS_BADGES: Record<
  AdminReturnRequestItem["status"],
  { label: string; cls: string }
> = {
  PENDING: {
    label: "Menunggu",
    cls: "border-badge-po-border bg-badge-po-bg text-badge-po-fg",
  },
  APPROVED: {
    label: "Disetujui",
    cls: "border-primary/30 bg-surface text-primary",
  },
  COMPLETED: {
    label: "Selesai",
    cls: "border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg",
  },
  REJECTED: {
    label: "Ditolak",
    cls: "border-badge-deal-border bg-badge-deal-bg text-destructive",
  },
};

export function AdminReturnsClient({
  initialRequests,
}: AdminReturnsClientProps) {
  const router = useRouter();
  const [requests, setRequests] = React.useState(initialRequests);
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialRequests[0]?.id ?? null
  );
  const [status, setStatus] = React.useState<AdminReturnRequestItem["status"]>(
    initialRequests[0]?.status ?? "PENDING"
  );
  const [adminNote, setAdminNote] = React.useState(
    initialRequests[0]?.adminNote ?? ""
  );
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    setRequests(initialRequests);
  }, [initialRequests]);

  const selected = requests.find((r) => r.id === selectedId) ?? null;

  function selectRequest(item: AdminReturnRequestItem) {
    setSelectedId(item.id);
    setStatus(item.status);
    setAdminNote(item.adminNote ?? "");
    setError(null);
    setSavedMsg(null);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setError(null);
    setSavedMsg(null);

    startTransition(async () => {
      const res = await updateAdminReturnAction({
        returnRequestId: selected.id,
        status,
        adminNote: adminNote.trim() || null,
      });

      if (!res.ok) {
        setError(res.error ?? "Gagal memperbarui pengajuan retur.");
        return;
      }

      setSavedMsg("Status pengajuan retur berhasil diperbarui.");
      router.refresh();
    });
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Tukar Ukuran &amp; Retur
        </h1>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">
          {requests.length} pengajuan retur / tukar ukuran dari pembeli (garansi
          7 hari).
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left List (7 cols) */}
        <section className="rounded-[8px] border border-border bg-background p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-display text-base font-semibold text-foreground">
              Daftar Pengajuan
            </h2>
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {requests.filter((r) => r.status === "PENDING").length} menunggu
            </span>
          </div>

          {requests.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Belum ada pengajuan tukar ukuran atau retur dari pembeli.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {requests.map((item) => {
                const badge = STATUS_BADGES[item.status];
                const isSelected = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectRequest(item)}
                    className={cn(
                      "flex w-full items-start justify-between gap-4 py-4 text-left transition-colors",
                      isSelected && "-mx-3 rounded-[6px] bg-background-alt px-3"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-foreground tabular-nums">
                          {item.orderCode}
                        </span>
                        <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold text-foreground">
                          {item.type === "SIZE_EXCHANGE"
                            ? `Tukar EU ${item.requestedSizeEu ?? "-"}`
                            : "Retur Refund"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-foreground">
                        {item.customerName} · {item.itemsSummary}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {item.reason}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                          badge.cls
                        )}
                      >
                        {badge.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {formatIDR(item.orderTotal)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Review Panel (5 cols) */}
        <section className="rounded-[8px] border border-border bg-background p-6 xl:col-span-5">
          <div className="mb-5 flex items-center gap-2 border-b border-border pb-4">
            <RefreshCw className="h-4 w-4 stroke-[1.5] text-primary" />
            <h2 className="font-display text-base font-semibold text-foreground">
              Tinjau Pengajuan
            </h2>
          </div>

          {!selected ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Pilih pengajuan di sebelah kiri untuk memprosesnya.
            </p>
          ) : (
            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <div className="rounded-[6px] border border-border bg-background-alt p-4 text-xs leading-relaxed">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-foreground tabular-nums">
                    {selected.orderCode}
                  </span>
                  <Link
                    href={`/admin/orders/${selected.orderId}`}
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    <span>Lihat Pesanan</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {selected.customerName} ({selected.customerEmail})
                </p>
                <p className="mt-2 font-medium text-foreground">
                  {selected.itemsSummary}
                </p>
                {selected.type === "SIZE_EXCHANGE" && (
                  <p className="mt-1 font-semibold text-primary">
                    Ukuran Pengganti Diminta: EU {selected.requestedSizeEu}
                  </p>
                )}
                <p className="mt-2 text-foreground">{selected.reason}</p>
                {selected.evidenceImageUrl &&
                  /^https?:\/\//i.test(selected.evidenceImageUrl) && (
                    <a
                      href={selected.evidenceImageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-medium text-primary underline"
                    >
                      <span>Lihat Bukti Unboxing</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {error}
                </p>
              )}

              {savedMsg && (
                <div className="flex items-center gap-2 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg px-3.5 py-2.5 text-xs font-medium text-badge-ready-fg">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{savedMsg}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-return-status"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Keputusan Admin
                </label>
                <select
                  id="admin-return-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value as AdminReturnRequestItem["status"]
                    )
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="PENDING">PENDING — Menunggu</option>
                  <option value="APPROVED">APPROVED — Disetujui</option>
                  <option value="REJECTED">REJECTED — Ditolak</option>
                  <option value="COMPLETED">COMPLETED — Selesai</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="admin-return-note"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Catatan untuk Pembeli (Instruksi Pengiriman / Alasan)
                </label>
                <textarea
                  id="admin-return-note"
                  rows={3}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Contoh: Disetujui. Kirim kembali sepatu dengan double-box ke gudang Jakarta Selatan..."
                  className="w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Simpan Keputusan</span>
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
