import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { expireStalePendingOrders } from "@/server/services/order.service";

function isAuthorizedCronRequest(request: NextRequest): {
  configured: boolean;
  authorized: boolean;
} {
  const secret = process.env.CRON_SECRET?.trim() ?? "";
  if (!secret) {
    return { configured: false, authorized: false };
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) {
    return { configured: true, authorized: false };
  }

  const provided = authHeader.slice(prefix.length).trim();
  const expectedBuf = Buffer.from(secret, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return { configured: true, authorized: false };
  }

  return {
    configured: true,
    authorized: crypto.timingSafeEqual(expectedBuf, providedBuf),
  };
}

async function handleExpireOrdersCron(request: NextRequest) {
  const auth = isAuthorizedCronRequest(request);
  if (!auth.configured) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on the server" },
      { status: 503 }
    );
  }

  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawCutoff = request.nextUrl.searchParams.get("cutoffMinutes");
  const parsedCutoff = rawCutoff ? Number.parseInt(rawCutoff, 10) : 20;
  const cutoffMinutes =
    Number.isFinite(parsedCutoff) && parsedCutoff >= 5 && parsedCutoff <= 1440
      ? parsedCutoff
      : 20;

  try {
    const summary = await expireStalePendingOrders(cutoffMinutes);
    return NextResponse.json({
      ok: true,
      cutoffMinutes,
      ...summary,
    });
  } catch (error) {
    console.error("[/api/cron/expire-orders] Error:", error);
    return NextResponse.json(
      { error: "Failed to reconcile stale pending orders" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleExpireOrdersCron(request);
}

export async function POST(request: NextRequest) {
  return handleExpireOrdersCron(request);
}
