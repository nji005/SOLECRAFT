import { describe, expect, it } from "vitest";
import {
  calculateShippingCost,
  createOrderSchema,
  getPaymentMethodById,
  isInstantCourierEligible,
  PAYMENT_METHOD_IDS,
  PAYMENT_METHODS,
} from "@/shared/schemas/checkout.schema";
import {
  canTransitionAdminOrderStatus,
  getAllowedNextOrderStatuses,
  isTerminalOrderStatus,
} from "@/shared/utils/order-status";

describe("isInstantCourierEligible", () => {
  it("allows Jakarta & Jabodetabek cities", () => {
    expect(isInstantCourierEligible("Jakarta Selatan", "DKI Jakarta")).toBe(
      true
    );
    expect(isInstantCourierEligible("Jakarta Barat", "DKI Jakarta")).toBe(true);
    expect(isInstantCourierEligible("Kepulauan Seribu", "DKI Jakarta")).toBe(
      true
    );
    expect(isInstantCourierEligible("Depok", "Jawa Barat")).toBe(true);
    expect(isInstantCourierEligible("Kota Tangerang Selatan", "Banten")).toBe(
      true
    );
    expect(isInstantCourierEligible("Bekasi", "Jawa Barat")).toBe(true);
    expect(isInstantCourierEligible("Kabupaten Bogor", "Jawa Barat")).toBe(true);
  });

  it("rejects destinations outside Jakarta & Jabodetabek", () => {
    expect(isInstantCourierEligible("Bandung", "Jawa Barat")).toBe(false);
    expect(isInstantCourierEligible("Surabaya", "Jawa Timur")).toBe(false);
    expect(isInstantCourierEligible("Denpasar", "Bali")).toBe(false);
    expect(isInstantCourierEligible("Medan", "Sumatera Utara")).toBe(false);
    expect(isInstantCourierEligible("", "")).toBe(false);
  });
});

describe("calculateShippingCost", () => {
  it("charges base rates for JNE YES and Instant Courier", () => {
    expect(calculateShippingCost("jne-yes", 1500000)).toBe(35000);
    expect(calculateShippingCost("jne-yes", 3500000)).toBe(35000);
    expect(calculateShippingCost("instant", 2500000)).toBe(55000);
  });

  it("applies free shipping threshold (>= Rp 2.000.000) for SiCepat REG", () => {
    expect(calculateShippingCost("sicepat-reg", 1999000)).toBe(20000);
    expect(calculateShippingCost("sicepat-reg", 2000000)).toBe(0);
    expect(calculateShippingCost("sicepat-reg", 3200000)).toBe(0);
  });
});

describe("Admin Order Status State Machine", () => {
  it("restricts PENDING transitions strictly to PAID, CANCELLED, EXPIRED", () => {
    expect(getAllowedNextOrderStatuses("PENDING")).toEqual([
      "PAID",
      "CANCELLED",
      "EXPIRED",
    ]);
    expect(canTransitionAdminOrderStatus("PENDING", "PAID")).toBe(true);
    expect(canTransitionAdminOrderStatus("PENDING", "CANCELLED")).toBe(true);
    expect(canTransitionAdminOrderStatus("PENDING", "EXPIRED")).toBe(true);
    expect(canTransitionAdminOrderStatus("PENDING", "PROCESSING")).toBe(false);
    expect(canTransitionAdminOrderStatus("PENDING", "SHIPPED")).toBe(false);
    expect(canTransitionAdminOrderStatus("PENDING", "DELIVERED")).toBe(false);
  });

  it("allows valid fulfillment progression from PAID -> PROCESSING -> SHIPPED -> DELIVERED", () => {
    expect(canTransitionAdminOrderStatus("PAID", "PROCESSING")).toBe(true);
    expect(canTransitionAdminOrderStatus("PAID", "SHIPPED")).toBe(true);
    expect(canTransitionAdminOrderStatus("PAID", "CANCELLED")).toBe(true);
    expect(canTransitionAdminOrderStatus("PAID", "DELIVERED")).toBe(false);

    expect(canTransitionAdminOrderStatus("PROCESSING", "SHIPPED")).toBe(true);
    expect(canTransitionAdminOrderStatus("PROCESSING", "CANCELLED")).toBe(true);
    expect(canTransitionAdminOrderStatus("PROCESSING", "DELIVERED")).toBe(
      false
    );

    expect(canTransitionAdminOrderStatus("SHIPPED", "DELIVERED")).toBe(true);
    expect(canTransitionAdminOrderStatus("SHIPPED", "CANCELLED")).toBe(false);
  });

  it("treats DELIVERED, CANCELLED, and EXPIRED as terminal statuses", () => {
    expect(isTerminalOrderStatus("DELIVERED")).toBe(true);
    expect(isTerminalOrderStatus("CANCELLED")).toBe(true);
    expect(isTerminalOrderStatus("EXPIRED")).toBe(true);

    expect(canTransitionAdminOrderStatus("CANCELLED", "PAID")).toBe(false);
    expect(canTransitionAdminOrderStatus("EXPIRED", "PROCESSING")).toBe(false);
    expect(canTransitionAdminOrderStatus("DELIVERED", "SHIPPED")).toBe(false);

    // Same-status update (e.g. updating notes) remains permitted
    expect(canTransitionAdminOrderStatus("CANCELLED", "CANCELLED")).toBe(true);
  });
});

describe("Midtrans Core API Payment Method Validation", () => {
  const basePayload = {
    addressId: "addr_123",
    shippingMethodId: "jne-yes" as const,
    items: [{ variantId: "var_1", quantity: 1 }],
  };

  it("accepts all supported Midtrans Core API payment methods", () => {
    for (const methodId of PAYMENT_METHOD_IDS) {
      const parsed = createOrderSchema.safeParse({
        ...basePayload,
        paymentMethod: methodId,
      });
      expect(parsed.success).toBe(true);
      const meta = getPaymentMethodById(methodId);
      expect(meta).toBeDefined();
      expect(meta?.instructions.length).toBeGreaterThan(0);
    }
    expect(PAYMENT_METHODS.length).toBe(PAYMENT_METHOD_IDS.length);
  });

  it("rejects missing or unsupported payment methods", () => {
    expect(createOrderSchema.safeParse(basePayload).success).toBe(false);
    expect(
      createOrderSchema.safeParse({
        ...basePayload,
        paymentMethod: "credit_card_unsupported",
      }).success
    ).toBe(false);
    expect(
      createOrderSchema.safeParse({
        ...basePayload,
        paymentMethod: "",
      }).success
    ).toBe(false);
  });
});
