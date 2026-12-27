"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";

declare global {
  interface Window {
    snap?: {
      pay: (
        snapToken: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

const SNAP_SCRIPT_ID = "midtrans-snap-script";

export function buildMidtransHostedUrl(snapToken: string): string {
  const snapUrl =
    process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL ||
    "https://app.sandbox.midtrans.com/snap/snap.js";
  const isProd =
    snapUrl.includes("app.midtrans.com") && !snapUrl.includes("sandbox");
  const base = isProd
    ? "https://app.midtrans.com/snap/v2/vtweb"
    : "https://app.sandbox.midtrans.com/snap/v2/vtweb";
  return `${base}/${snapToken}`;
}

export function loadMidtransSnapScript(
  clientKeyOverride?: string | null
): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }

    if (window.snap) {
      resolve(true);
      return;
    }

    // Remove any stale script tag that finished/errored without populating window.snap
    const existing = document.getElementById(SNAP_SCRIPT_ID);
    if (existing) {
      existing.remove();
    }

    const snapUrl =
      process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL ||
      "https://app.sandbox.midtrans.com/snap/snap.js";
    const clientKey =
      clientKeyOverride?.trim() ||
      process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ||
      "";

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(ok);
    };

    const timeoutId = window.setTimeout(() => finish(Boolean(window.snap)), 10000);

    const script = document.createElement("script");
    script.id = SNAP_SCRIPT_ID;
    script.src = snapUrl;
    if (clientKey) {
      script.setAttribute("data-client-key", clientKey);
    }
    script.async = true;
    script.onload = () => finish(Boolean(window.snap));
    script.onerror = () => finish(false);
    document.body.appendChild(script);
  });
}

export async function openMidtransSnapPopup(
  snapToken: string,
  callbacks: {
    onSuccess?: () => void;
    onPending?: () => void;
    onError?: () => void;
    onClose?: () => void;
  },
  clientKeyOverride?: string | null
): Promise<boolean> {
  const loaded = await loadMidtransSnapScript(clientKeyOverride);
  if (!loaded || !window.snap) {
    return false;
  }

  try {
    window.snap.pay(snapToken, {
      onSuccess: () => callbacks.onSuccess?.(),
      onPending: () => callbacks.onPending?.(),
      onError: () => callbacks.onError?.(),
      onClose: () => callbacks.onClose?.(),
    });
    return true;
  } catch (err) {
    console.error("[openMidtransSnapPopup] window.snap.pay error:", err);
    return false;
  }
}

interface MidtransButtonProps {
  snapToken: string | null;
  orderCode: string;
  label?: string;
  className?: string;
}

export function MidtransButton({
  snapToken,
  orderCode,
  label = "Complete Payment",
  className,
}: MidtransButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  async function handleRetryPay() {
    setNotice(null);
    if (!snapToken) {
      setNotice(
        "Midtrans Sandbox keys are not configured in .env yet. Configure MIDTRANS_SERVER_KEY and NEXT_PUBLIC_MIDTRANS_CLIENT_KEY to open Snap."
      );
      return;
    }

    setLoading(true);
    const opened = await openMidtransSnapPopup(snapToken, {
      onSuccess: () => {
        router.push(`/account/orders/${orderCode}?payment=success`);
        router.refresh();
      },
      onPending: () => {
        router.push(`/account/orders/${orderCode}?payment=pending`);
        router.refresh();
      },
      onError: () => {
        setNotice("Payment was not completed. Please try again.");
      },
      onClose: () => {
        setLoading(false);
      },
    });

    if (!opened) {
      setNotice(
        "Popup Snap tidak terbuka di browser ini. Anda bisa langsung lanjut melalui halaman pembayaran Midtrans."
      );
    }
    setLoading(false);
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        disabled={loading}
        onClick={handleRetryPay}
        className={
          className ??
          "inline-flex h-10 items-center gap-1.5 rounded-[4px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        }
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Opening Midtrans...</span>
          </>
        ) : (
          <>
            <span>{label}</span>
            <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
          </>
        )}
      </button>
      {notice && (
        <div className="flex max-w-xs flex-col items-end gap-1 text-right text-[11px] text-badge-po-fg">
          <p>{notice}</p>
          {snapToken && (
            <a
              href={buildMidtransHostedUrl(snapToken)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline underline-offset-4 hover:text-primary-hover"
            >
              Buka Halaman Midtrans ↗
            </a>
          )}
        </div>
      )}
    </div>
  );
}
