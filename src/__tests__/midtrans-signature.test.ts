import crypto from "crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { verifyMidtransSignature } from "@/server/midtrans";

function signPayload(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey: string
): string {
  return crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");
}

describe("verifyMidtransSignature", () => {
  const originalKey = process.env.MIDTRANS_SERVER_KEY;
  const TEST_SERVER_KEY = "SB-Mid-server-test-secret-key-12345";

  beforeEach(() => {
    process.env.MIDTRANS_SERVER_KEY = TEST_SERVER_KEY;
  });

  afterEach(() => {
    process.env.MIDTRANS_SERVER_KEY = originalKey;
  });

  it("returns true for a valid SHA-512 Midtrans webhook signature", () => {
    const orderId = "SC-20261227-1001";
    const statusCode = "200";
    const grossAmount = "2499000.00";
    const signatureKey = signPayload(
      orderId,
      statusCode,
      grossAmount,
      TEST_SERVER_KEY
    );

    expect(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey,
      })
    ).toBe(true);
  });

  it("accepts uppercase hex signature strings", () => {
    const orderId = "SC-20261227-1002";
    const statusCode = "200";
    const grossAmount = "1500000.00";
    const signatureKey = signPayload(
      orderId,
      statusCode,
      grossAmount,
      TEST_SERVER_KEY
    ).toUpperCase();

    expect(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey,
      })
    ).toBe(true);
  });

  it("returns false for an invalid signature", () => {
    expect(
      verifyMidtransSignature({
        orderId: "SC-20261227-1001",
        statusCode: "200",
        grossAmount: "2499000.00",
        signatureKey: "0".repeat(128),
      })
    ).toBe(false);
  });

  it("returns false when gross_amount has been tampered with", () => {
    const orderId = "SC-20261227-1003";
    const statusCode = "200";
    const originalGross = "2499000.00";
    const signatureKey = signPayload(
      orderId,
      statusCode,
      originalGross,
      TEST_SERVER_KEY
    );

    expect(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount: "10000.00",
        signatureKey,
      })
    ).toBe(false);
  });

  it("returns false when MIDTRANS_SERVER_KEY is missing", () => {
    process.env.MIDTRANS_SERVER_KEY = "";
    expect(
      verifyMidtransSignature({
        orderId: "SC-20261227-1004",
        statusCode: "200",
        grossAmount: "2499000.00",
        signatureKey: "a".repeat(128),
      })
    ).toBe(false);
  });
});
