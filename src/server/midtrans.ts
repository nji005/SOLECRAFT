import "server-only";
import crypto from "crypto";
import midtransClient from "midtrans-client";
import type { PaymentMethodId } from "@/shared/types/payment";

const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";

export const PAYMENT_EXPIRY_MINUTES = 15;

export function getMidtransClientKey(): string | null {
  return (
    process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim() ||
    process.env.MIDTRANS_CLIENT_KEY?.trim() ||
    null
  );
}

export function getMidtransSnapScriptUrl(): string {
  const custom = process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL?.trim();
  if (custom) return custom;
  return isProduction
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";
}

export function isMidtransChannelNotActivatedError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as {
    httpStatusCode?: number | string;
    ApiResponse?: { status_code?: string; status_message?: string };
    message?: string;
  };
  const code = String(err.httpStatusCode ?? err.ApiResponse?.status_code ?? "");
  if (code === "402") return true;
  const msg = `${err.ApiResponse?.status_message ?? ""} ${err.message ?? ""}`.toLowerCase();
  return msg.includes("402") || msg.includes("not activated");
}

function formatMidtransOrderTime(date = new Date()): string {
  const wibMs = date.getTime() + 7 * 60 * 60 * 1000;
  const d = new Date(wibMs);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  const ss = String(d.getUTCSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss} +0700`;
}

const SNAP_ENABLED_PAYMENTS_MAP: Record<PaymentMethodId, string[]> = {
  bca_va: ["bca_va"],
  mandiri_bill: ["echannel"],
  bni_va: ["bni_va"],
  bri_va: ["bri_va"],
  permata_va: ["permata_va"],
  qris: ["other_qris"],
  gopay: ["gopay"],
};

export function isMidtransConfigured(): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  return serverKey.length > 0;
}

function getMidtransKeys(): { serverKey: string; clientKey: string } {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  const clientKey =
    process.env.MIDTRANS_CLIENT_KEY?.trim() ??
    process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim() ??
    "";

  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY is not configured");
  }

  return { serverKey, clientKey };
}

function getCoreApiClient() {
  const { serverKey, clientKey } = getMidtransKeys();
  return new midtransClient.CoreApi({
    isProduction,
    serverKey,
    clientKey,
  });
}

function getSnapClient() {
  const { serverKey, clientKey } = getMidtransKeys();
  return new midtransClient.Snap({
    isProduction,
    serverKey,
    clientKey,
  });
}

export interface MidtransLineItem {
  id: string;
  price: number;
  quantity: number;
  name: string;
}

export interface CreateCoreApiChargeParams {
  orderCode: string;
  grossAmount: number;
  paymentMethod: PaymentMethodId;
  customer: {
    firstName: string;
    email: string;
    phone: string;
  };
  items: MidtransLineItem[];
  shippingCost: number;
  discountAmount: number;
  voucherCode?: string | null;
}

export interface CoreApiChargeResult {
  transactionId: string | null;
  paymentType: string;
  vaNumber: string | null;
  billerCode: string | null;
  billKey: string | null;
  qrCodeUrl: string | null;
  deeplinkUrl: string | null;
  expiresAt: Date;
}

function buildItemDetails(params: {
  items: MidtransLineItem[];
  shippingCost: number;
  discountAmount: number;
  voucherCode?: string | null;
}): MidtransLineItem[] {
  const itemDetails: MidtransLineItem[] = params.items.map((item) => ({
    id: item.id.slice(0, 50),
    price: item.price,
    quantity: item.quantity,
    name: item.name.slice(0, 50),
  }));

  if (params.shippingCost > 0) {
    itemDetails.push({
      id: "SHIPPING",
      price: params.shippingCost,
      quantity: 1,
      name: "Ongkos Kirim Berasuransi",
    });
  }

  if (params.discountAmount > 0) {
    itemDetails.push({
      id: params.voucherCode
        ? `VOUCHER-${params.voucherCode}`.slice(0, 50)
        : "VOUCHER",
      price: -params.discountAmount,
      quantity: 1,
      name: params.voucherCode
        ? `Voucher ${params.voucherCode}`.slice(0, 50)
        : "Diskon Promo",
    });
  }

  return itemDetails;
}

/**
 * Parses Midtrans `expiry_time` string (usually "YYYY-MM-DD HH:mm:ss" in Asia/Jakarta +07:00)
 * into a UTC Date, falling back to `now + PAYMENT_EXPIRY_MINUTES`.
 */
function parseMidtransExpiryTime(raw: unknown): Date {
  const fallback = new Date(Date.now() + PAYMENT_EXPIRY_MINUTES * 60 * 1000);
  if (typeof raw !== "string" || !raw.trim()) {
    return fallback;
  }

  const trimmed = raw.trim();
  // Midtrans Core API standard format: "2026-12-27 19:30:00" (WIB / UTC+7)
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    const isoWib = `${trimmed.replace(/\s+/, "T")}+07:00`;
    const parsed = new Date(isoWib);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

interface MidtransChargeRawResponse {
  transaction_id?: string;
  payment_type?: string;
  expiry_time?: string;
  va_numbers?: Array<{ bank?: string; va_number?: string }>;
  permata_va_number?: string;
  biller_code?: string;
  bill_key?: string;
  actions?: Array<{ name?: string; method?: string; url?: string }>;
}

/**
 * Creates a direct Midtrans Core API charge without Snap popup.
 * Returns structured VA / Bill Key / QRIS / GoPay instructions + expiry timestamp.
 */
export async function createCoreApiCharge(
  params: CreateCoreApiChargeParams
): Promise<CoreApiChargeResult> {
  const coreApi = getCoreApiClient();

  const itemDetails = buildItemDetails({
    items: params.items,
    shippingCost: params.shippingCost,
    discountAmount: params.discountAmount,
    voucherCode: params.voucherCode,
  });

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.BETTER_AUTH_URL ??
    "http://localhost:3000";

  const basePayload: Record<string, unknown> = {
    transaction_details: {
      order_id: params.orderCode,
      gross_amount: params.grossAmount,
    },
    item_details: itemDetails,
    customer_details: {
      first_name: params.customer.firstName,
      email: params.customer.email,
      phone: params.customer.phone,
    },
    custom_expiry: {
      order_time: formatMidtransOrderTime(),
      expiry_duration: PAYMENT_EXPIRY_MINUTES,
      unit: "minute",
    },
  };

  let chargePayload: Record<string, unknown>;

  switch (params.paymentMethod) {
    case "bca_va":
      chargePayload = {
        ...basePayload,
        payment_type: "bank_transfer",
        bank_transfer: { bank: "bca" },
      };
      break;
    case "bni_va":
      chargePayload = {
        ...basePayload,
        payment_type: "bank_transfer",
        bank_transfer: { bank: "bni" },
      };
      break;
    case "bri_va":
      chargePayload = {
        ...basePayload,
        payment_type: "bank_transfer",
        bank_transfer: { bank: "bri" },
      };
      break;
    case "permata_va":
      chargePayload = {
        ...basePayload,
        payment_type: "permata",
      };
      break;
    case "mandiri_bill":
      chargePayload = {
        ...basePayload,
        payment_type: "echannel",
        echannel: {
          bill_info1: "Payment:",
          bill_info2: "SoleCraft Order",
        },
      };
      break;
    case "qris":
      chargePayload = {
        ...basePayload,
        payment_type: "qris",
        qris: { acquirer: "gopay" },
      };
      break;
    case "gopay":
      chargePayload = {
        ...basePayload,
        payment_type: "gopay",
        gopay: {
          enable_callback: true,
          callback_url: `${appUrl}/payment/${params.orderCode}`,
        },
      };
      break;
  }

  const raw = (await coreApi.charge(
    chargePayload
  )) as unknown as MidtransChargeRawResponse;

  const actions = Array.isArray(raw.actions) ? raw.actions : [];
  const qrAction = actions.find((a) => a.name === "generate-qr-code");
  const deeplinkAction = actions.find((a) => a.name === "deeplink-redirect");

  const vaNumber =
    params.paymentMethod === "permata_va"
      ? (raw.permata_va_number ?? raw.va_numbers?.[0]?.va_number ?? null)
      : (raw.va_numbers?.[0]?.va_number ?? null);

  return {
    transactionId: raw.transaction_id ?? null,
    paymentType: raw.payment_type ?? String(chargePayload.payment_type),
    vaNumber,
    billerCode: raw.biller_code ?? null,
    billKey: raw.bill_key ?? null,
    qrCodeUrl: qrAction?.url ?? null,
    deeplinkUrl: deeplinkAction?.url ?? null,
    expiresAt: parseMidtransExpiryTime(raw.expiry_time),
  };
}

export interface CreateSnapParams {
  orderCode: string;
  grossAmount: number;
  paymentMethod?: PaymentMethodId;
  customer: {
    firstName: string;
    email: string;
    phone: string;
  };
  items: MidtransLineItem[];
  shippingCost: number;
  discountAmount: number;
  voucherCode?: string | null;
}

export async function createSnapTransaction(params: CreateSnapParams): Promise<{
  token: string;
  redirectUrl: string;
}> {
  const snap = getSnapClient();
  const itemDetails = buildItemDetails({
    items: params.items,
    shippingCost: params.shippingCost,
    discountAmount: params.discountAmount,
    voucherCode: params.voucherCode,
  });

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.BETTER_AUTH_URL ??
    "http://localhost:3000";

  const enabledPayments = params.paymentMethod
    ? SNAP_ENABLED_PAYMENTS_MAP[params.paymentMethod]
    : undefined;

  const transaction = await snap.createTransaction({
    transaction_details: {
      order_id: params.orderCode,
      gross_amount: params.grossAmount,
    },
    ...(enabledPayments ? { enabled_payments: enabledPayments } : {}),
    item_details: itemDetails,
    customer_details: {
      first_name: params.customer.firstName,
      email: params.customer.email,
      phone: params.customer.phone,
    },
    expiry: {
      unit: "minutes",
      duration: PAYMENT_EXPIRY_MINUTES,
    },
    callbacks: {
      finish: `${appUrl}/payment/${params.orderCode}`,
      error: `${appUrl}/payment/${params.orderCode}`,
      pending: `${appUrl}/payment/${params.orderCode}`,
    },
  });

  return {
    token: transaction.token,
    redirectUrl: transaction.redirect_url,
  };
}

export interface VerifySignatureInput {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}

/**
 * Strictly verifies Midtrans webhook signature:
 * signature_key === SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)
 */
export function verifyMidtransSignature(input: VerifySignatureInput): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  if (!serverKey || !input.signatureKey) return false;

  const raw = `${input.orderId}${input.statusCode}${input.grossAmount}${serverKey}`;
  const expectedHex = crypto.createHash("sha512").update(raw).digest("hex");

  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const receivedBuf = Buffer.from(input.signatureKey.toLowerCase(), "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export interface MidtransTransactionStatusResult {
  transactionStatus: string;
  fraudStatus?: string;
  transactionId?: string;
  paymentType?: string;
}

/**
 * Queries Midtrans Core Status API (`GET /v2/{order_id}/status`) using Basic Auth.
 * Returns `{ transactionStatus: "NOT_FOUND" }` on HTTP 404.
 */
export async function getMidtransTransactionStatus(
  orderCode: string
): Promise<MidtransTransactionStatusResult> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY is not configured");
  }

  const apiBase = isProduction
    ? "https://api.midtrans.com"
    : "https://api.sandbox.midtrans.com";

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
  const response = await fetch(
    `${apiBase}/v2/${encodeURIComponent(orderCode)}/status`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      cache: "no-store",
    }
  );

  if (response.status === 404) {
    return { transactionStatus: "NOT_FOUND" };
  }

  const data = (await response.json().catch(() => null)) as {
    status_code?: string;
    transaction_status?: string;
    fraud_status?: string;
    transaction_id?: string;
    payment_type?: string;
  } | null;

  if (data?.status_code === "404") {
    return { transactionStatus: "NOT_FOUND" };
  }

  if (!response.ok || !data?.transaction_status) {
    throw new Error(
      `Midtrans status API returned HTTP ${response.status} for ${orderCode}`
    );
  }

  return {
    transactionStatus: data.transaction_status,
    fraudStatus: data.fraud_status,
    transactionId: data.transaction_id,
    paymentType: data.payment_type,
  };
}

/**
 * Safely cancels or expires a Midtrans transaction (`POST /v2/{order_id}/cancel`,
 * with fallback to `POST /v2/{order_id}/expire`) so locally cancelled/expired orders
 * can no longer be paid at Midtrans.
 * Never throws on 404, already-finalized, or transient network errors so local DB
 * rollbacks always succeed.
 */
export async function cancelOrExpireMidtransTransaction(
  orderCode: string
): Promise<{ ok: boolean; status?: string }> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  if (!serverKey) {
    return { ok: true, status: "SKIPPED_UNCONFIGURED" };
  }

  const apiBase = isProduction
    ? "https://api.midtrans.com"
    : "https://api.sandbox.midtrans.com";
  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
  const encodedOrderCode = encodeURIComponent(orderCode);

  const postAction = async (action: "cancel" | "expire") => {
    const response = await fetch(
      `${apiBase}/v2/${encodedOrderCode}/${action}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Basic ${authHeader}`,
        },
        cache: "no-store",
      }
    );

    const data = (await response.json().catch(() => null)) as {
      status_code?: string;
      status_message?: string;
      transaction_status?: string;
    } | null;

    return { httpStatus: response.status, ok: response.ok, data };
  };

  try {
    const cancelRes = await postAction("cancel");
    const cancelCode = cancelRes.data?.status_code;
    const cancelTxStatus = cancelRes.data?.transaction_status;

    if (cancelRes.httpStatus === 404 || cancelCode === "404") {
      return { ok: true, status: "NOT_FOUND" };
    }

    if (
      cancelCode === "200" ||
      cancelTxStatus === "cancel" ||
      cancelTxStatus === "expire"
    ) {
      return { ok: true, status: cancelTxStatus ?? "cancel" };
    }

    // Fallback to `/expire` (e.g., 412 or channels that only support expire)
    const expireRes = await postAction("expire");
    const expireCode = expireRes.data?.status_code;
    const expireTxStatus = expireRes.data?.transaction_status;

    if (expireRes.httpStatus === 404 || expireCode === "404") {
      return { ok: true, status: "NOT_FOUND" };
    }

    if (
      expireCode === "200" ||
      expireCode === "407" ||
      expireTxStatus === "expire" ||
      expireTxStatus === "cancel"
    ) {
      return { ok: true, status: expireTxStatus ?? "expire" };
    }

    if (expireCode === "412") {
      // 412 = Merchant cannot modify status (commonly already cancelled/expired/settled)
      return { ok: true, status: "ALREADY_FINAL" };
    }

    console.error("[Midtrans cancelOrExpireMidtransTransaction] Sync failed:", {
      orderCode,
      cancelStatus: cancelCode ?? cancelRes.httpStatus,
      cancelMessage: cancelRes.data?.status_message,
      expireStatus: expireCode ?? expireRes.httpStatus,
      expireMessage: expireRes.data?.status_message,
    });

    return {
      ok: false,
      status: expireCode ?? String(expireRes.httpStatus),
    };
  } catch (error) {
    console.error(
      "[Midtrans cancelOrExpireMidtransTransaction] Network error:",
      {
        orderCode,
        error: error instanceof Error ? error.message : String(error),
      }
    );
    return { ok: false, status: "NETWORK_ERROR" };
  }
}
