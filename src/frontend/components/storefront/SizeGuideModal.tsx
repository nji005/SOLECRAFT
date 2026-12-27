"use client";

import * as React from "react";
import { Info, Ruler, X } from "lucide-react";
import type { BrandSizeGuide } from "@/shared/types/size-guide";
import { cn } from "@/frontend/lib/utils";

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
  brandName: string;
  sizeGuide: BrandSizeGuide;
  selectedEu?: string | null;
}

export function SizeGuideModal({
  open,
  onClose,
  brandName,
  sizeGuide,
  selectedEu,
}: SizeGuideModalProps) {
  React.useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${brandName} Size Guide`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[8px] border border-border bg-background"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border bg-background-alt px-6 py-5">
          <div>
            <div className="flex items-center gap-2 text-primary">
              <Ruler className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-[0.12em] uppercase">
                Per-Brand Conversion Chart
              </span>
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-foreground">
              {brandName} Size Guide
            </h2>
            {sizeGuide.unitNote && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {sizeGuide.unitNote}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
          >
            <X className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
          </button>
        </div>

        {/* Fit Notes Banner */}
        {sizeGuide.fitNotes && (
          <div className="flex items-start gap-2.5 border-b border-border bg-surface px-6 py-3 text-xs text-foreground">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-primary"
              aria-hidden="true"
            />
            <span>
              <strong>Fit Advice:</strong> {sizeGuide.fitNotes}
            </span>
          </div>
        )}

        {/* Conversion Table */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="overflow-hidden rounded-[4px] border border-border">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-border bg-background-alt">
                <tr>
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                    US
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                    UK
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                    EU
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                    CM (Foot Length)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[13px] text-foreground tabular-nums">
                {sizeGuide.rows.map((row) => {
                  const isHighlighted =
                    selectedEu &&
                    row.eu.trim().toLowerCase() ===
                      selectedEu.trim().toLowerCase();
                  return (
                    <tr
                      key={`${row.us}-${row.eu}`}
                      className={cn(
                        isHighlighted
                          ? "bg-background-alt font-semibold text-primary"
                          : "hover:bg-background-alt/50"
                      )}
                    >
                      <td className="px-4 py-2.5">{row.us}</td>
                      <td className="px-4 py-2.5">{row.uk}</td>
                      <td className="px-4 py-2.5 font-semibold">EU {row.eu}</td>
                      <td className="px-4 py-2.5">{row.cm} cm</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Tip: Measure your foot length in CM from heel to longest toe while
            standing on a flat floor with everyday socks. For wider feet, go up
            0.5 size.
          </p>
        </div>
      </div>
    </div>
  );
}
