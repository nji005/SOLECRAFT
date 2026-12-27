"use client";

import * as React from "react";
import { Download, Mail, Search } from "lucide-react";
import type { AdminNewsletterSubscriberItem } from "@/shared/types/admin";
import { cn } from "@/frontend/lib/utils";

interface AdminNewsletterClientProps {
  subscribers: AdminNewsletterSubscriberItem[];
}

export function AdminNewsletterClient({
  subscribers,
}: AdminNewsletterClientProps) {
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<"ACTIVE" | "ALL" | "UNSUBSCRIBED">(
    "ACTIVE"
  );

  const activeCount = subscribers.filter((s) => s.isSubscribed).length;

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return subscribers.filter((s) => {
      if (filter === "ACTIVE" && !s.isSubscribed) return false;
      if (filter === "UNSUBSCRIBED" && s.isSubscribed) return false;
      if (!q) return true;
      return s.email.toLowerCase().includes(q);
    });
  }, [subscribers, query, filter]);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Pelanggan Newsletter
          </h1>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            {activeCount} pelanggan aktif dari {subscribers.length} total
            pendaftar · Siap ekspor CSV untuk kampanye email.
          </p>
        </div>

        <a
          href="/api/admin/newsletter/export"
          download
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[4px] bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          <Download className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
          <span>Ekspor CSV Aktif ({activeCount})</span>
        </a>
      </header>

      <section className="rounded-[8px] border border-border bg-background p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari alamat email subscriber..."
              aria-label="Cari subscriber"
              className="h-10 w-full rounded-[4px] border border-border bg-background-alt pr-3 pl-9 text-sm text-foreground focus:border-primary focus:bg-background focus:outline-none"
            />
          </div>

          <div className="inline-flex items-center gap-1 rounded-[4px] border border-border bg-background-alt p-1">
            {(
              [
                { key: "ACTIVE", label: "Aktif" },
                { key: "ALL", label: "Semua" },
                { key: "UNSUBSCRIBED", label: "Berhenti" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={cn(
                  "rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors",
                  filter === tab.key
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-[6px] border border-border">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-background-alt">
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Email Pelanggan
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Tanggal Daftar
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    Belum ada subscriber yang cocok dengan filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((sub) => (
                  <tr
                    key={sub.id}
                    className="transition-colors hover:bg-background-alt/60"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Mail className="h-4 w-4 shrink-0 stroke-[1.5] text-primary" />
                        <span className="text-sm font-medium text-foreground">
                          {sub.email}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                          sub.isSubscribed
                            ? "border-badge-ready-border bg-badge-ready-bg text-badge-ready-fg"
                            : "border-border bg-surface text-muted-foreground"
                        )}
                      >
                        {sub.isSubscribed ? "Aktif" : "Unsubscribed"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-muted-foreground tabular-nums">
                      {new Intl.DateTimeFormat("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(sub.createdAt))}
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
