"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RefreshCw } from "lucide-react";
import type { OrderReturnRequestSummary } from "@/shared/types/admin";
import { createReturnRequestAction } from "@/app/actions/return.actions";
import {
  CustomerImageUploader,
  type UploadedCustomerPhoto,
} from "./CustomerImageUploader";
import { cn } from "@/frontend/lib/utils";

interface ReturnRequestSectionProps {
  orderId: string;
  orderStatus: string;
  deliveredAtIso: string;
  existingRequests: OrderReturnRequestSummary[];
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getReturnStatusBadge(status: OrderReturnRequestSummary["status"]) {
  switch (status) {
    case "APPROVED":
    case "COMPLETED":
      return {
        label: status === "COMPLETED" ? "Selesai" : "Disetujui",
        cls: "border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg",
      };
    case "REJECTED":
      return {
        label: "Ditolak",
        cls: "border-badge-deal-border bg-badge-deal-bg text-destructive",
      };
    default:
      return {
        label: "Menunggu Tinjauan",
        cls: "border-badge-po-border bg-badge-po-bg text-badge-po-fg",
      };
  }
}

export function ReturnRequestSection({
  orderId,
  orderStatus,
  deliveredAtIso,
  existingRequests,
}: ReturnRequestSectionProps) {
  const router = useRouter();
  const [openForm, setOpenForm] = React.useState(false);
  const [type, setType] = React.useState<"SIZE_EXCHANGE" | "RETURN_REFUND">(
    "SIZE_EXCHANGE"
  );
  const [requestedSizeEu, setRequestedSizeEu] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [evidencePhoto, setEvidencePhoto] =
    React.useState<UploadedCustomerPhoto | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const withinWindow =
    orderStatus === "DELIVERED" &&
    Date.now() - new Date(deliveredAtIso).getTime() <= SEVEN_DAYS_MS;

  const hasActiveRequest = existingRequests.some(
    (r) => r.status === "PENDING" || r.status === "APPROVED"
  );

  const canSubmitNew = withinWindow && !hasActiveRequest;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await createReturnRequestAction({
        orderId,
        type,
        reason,
        requestedSizeEu: type === "SIZE_EXCHANGE" ? requestedSizeEu : null,
        evidenceImageUrl: evidencePhoto?.url ?? null,
      });

      if (!res.ok) {
        setError(res.error ?? "Gagal mengirim pengajuan.");
        return;
      }

      setSuccessMsg(
        "Pengajuan tukar ukuran / retur Anda berhasil dikirim dan sedang ditinjau tim SoleCraft."
      );
      setOpenForm(false);
      setReason("");
      setRequestedSizeEu("");
      setEvidencePhoto(null);
      router.refresh();
    });
  }

  if (existingRequests.length === 0 && orderStatus !== "DELIVERED") {
    return null;
  }

  return (
    <section className="rounded-[8px] border border-border bg-background p-4 lg:p-6">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 sm:items-center">
          <RefreshCw
            className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-primary sm:mt-0"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h3 className="font-display text-[15px] font-semibold text-foreground lg:text-base">
              Tukar Ukuran 7 Hari &amp; Retur
            </h3>
            <p className="text-xs text-muted-foreground">
              Berlaku 7 hari sejak pesanan diterima dengan kondisi deadstock
              &amp; segel SoleCraft utuh.
            </p>
          </div>
        </div>

        {canSubmitNew && !openForm && (
          <button
            type="button"
            onClick={() => setOpenForm(true)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[4px] border border-primary bg-background px-4 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground sm:h-9 sm:min-h-0 sm:w-auto"
          >
            <span>Ajukan Tukar Ukuran / Retur</span>
          </button>
        )}
      </div>

      {successMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-[6px] border border-badge-ready-border bg-badge-ready-bg px-4 py-3 text-xs font-medium text-badge-ready-fg">
          <Check className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {!withinWindow &&
        orderStatus === "DELIVERED" &&
        existingRequests.length === 0 && (
          <p className="mt-4 text-xs text-muted-foreground">
            Masa pengajuan tukar ukuran / retur 7 hari untuk pesanan ini telah
            berakhir.
          </p>
        )}

      {/* Existing Requests List */}
      {existingRequests.length > 0 && (
        <div className="mt-4 flex flex-col gap-3">
          {existingRequests.map((req) => {
            const badge = getReturnStatusBadge(req.status);
            return (
              <div
                key={req.id}
                className="rounded-[6px] border border-border bg-background-alt p-3.5 text-xs lg:p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    {req.type === "SIZE_EXCHANGE"
                      ? `Tukar Ukuran${req.requestedSizeEu ? ` → EU ${req.requestedSizeEu}` : ""}`
                      : "Pengajuan Retur & Refund"}
                  </span>
                  <span
                    className={cn(
                      "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                      badge.cls
                    )}
                  >
                    {badge.label}
                  </span>
                </div>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  Alasan: {req.reason}
                </p>
                {req.adminNote && (
                  <p className="mt-2 rounded-[4px] border border-border bg-background px-3 py-2 text-foreground">
                    <strong>Catatan Tim SoleCraft:</strong> {req.adminNote}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Submission Form */}
      {openForm && canSubmitNew && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 flex flex-col gap-4 rounded-[6px] border border-border bg-background-alt p-4 lg:mt-5 lg:p-5"
        >
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:gap-4">
            <div>
              <label
                htmlFor="return-type"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Jenis Pengajuan
              </label>
              <select
                id="return-type"
                value={type}
                onChange={(e) =>
                  setType(e.target.value as "SIZE_EXCHANGE" | "RETURN_REFUND")
                }
                className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none lg:h-10"
              >
                <option value="SIZE_EXCHANGE">Tukar Ukuran (Size Exchange)</option>
                <option value="RETURN_REFUND">Retur &amp; Pengembalian Dana</option>
              </select>
            </div>

            {type === "SIZE_EXCHANGE" && (
              <div>
                <label
                  htmlFor="return-size"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Ukuran EU Pengganti yang Diinginkan
                </label>
                <input
                  id="return-size"
                  type="text"
                  required
                  value={requestedSizeEu}
                  onChange={(e) => setRequestedSizeEu(e.target.value)}
                  placeholder="Contoh: 42.5 atau 43"
                  className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none lg:h-10"
                />
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="return-reason"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Alasan Pengajuan
            </label>
            <textarea
              id="return-reason"
              rows={3}
              required
              minLength={10}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Jelaskan kondisi sepatu (belum dipakai di luar ruangan, kotak & segel utuh) serta alasan tukar ukuran / retur..."
              className="w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <CustomerImageUploader
            folder="solecraft/returns"
            orderId={orderId}
            value={evidencePhoto}
            onChange={setEvidencePhoto}
            label="Foto Bukti Kondisi Sepatu / Unboxing (Opsional)"
            helperText="JPG, PNG, atau WEBP maks. 5 MB"
          />

          {error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={() => setOpenForm(false)}
              className="min-h-[44px] w-full rounded-[4px] border border-border bg-background px-4 text-xs font-medium text-muted-foreground hover:text-foreground sm:h-9 sm:min-h-0 sm:w-auto"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[4px] bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60 sm:h-9 sm:min-h-0 sm:w-auto"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Kirim Pengajuan</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
