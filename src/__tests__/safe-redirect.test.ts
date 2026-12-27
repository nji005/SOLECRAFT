import { describe, expect, it } from "vitest";
import { sanitizeCallbackUrl } from "@/shared/utils/safe-redirect";

describe("sanitizeCallbackUrl", () => {
  it("allows safe relative storefront paths", () => {
    expect(sanitizeCallbackUrl("/checkout")).toBe("/checkout");
    expect(sanitizeCallbackUrl("/account/orders")).toBe("/account/orders");
    expect(sanitizeCallbackUrl("/products/air-jordan-1-low-mocha")).toBe(
      "/products/air-jordan-1-low-mocha"
    );
  });

  it("preserves safe query strings and hash fragments", () => {
    expect(
      sanitizeCallbackUrl("/products?brand=nike&sort=price_asc#catalog")
    ).toBe("/products?brand=nike&sort=price_asc#catalog");
  });

  it("allows same-origin absolute URLs and normalizes them to relative path", () => {
    expect(
      sanitizeCallbackUrl(
        "http://localhost:3000/checkout?step=2",
        "http://localhost:3000"
      )
    ).toBe("/checkout?step=2");
  });

  it("blocks protocol-relative external URLs (//evil.com)", () => {
    expect(sanitizeCallbackUrl("//evil.com")).toBe("/");
    expect(sanitizeCallbackUrl("//evil.com/checkout")).toBe("/");
  });

  it("blocks external http/https origins", () => {
    expect(sanitizeCallbackUrl("https://evil.com")).toBe("/");
    expect(sanitizeCallbackUrl("https://evil.com/phish?next=/checkout")).toBe(
      "/"
    );
    expect(
      sanitizeCallbackUrl("https://evil.com/checkout", "http://localhost:3000")
    ).toBe("/");
  });

  it("blocks backslash-based open redirect payloads (/\\evil.com)", () => {
    expect(sanitizeCallbackUrl("/\\evil.com")).toBe("/");
    expect(sanitizeCallbackUrl("\\evil.com")).toBe("/");
    expect(sanitizeCallbackUrl("/checkout\\@evil.com")).toBe("/");
  });

  it("blocks non-http(s) schemes and empty inputs", () => {
    expect(sanitizeCallbackUrl("javascript:alert(1)")).toBe("/");
    expect(sanitizeCallbackUrl("data:text/html,<script>alert(1)</script>")).toBe(
      "/"
    );
    expect(sanitizeCallbackUrl("")).toBe("/");
    expect(sanitizeCallbackUrl("   ")).toBe("/");
    expect(sanitizeCallbackUrl(null)).toBe("/");
    expect(sanitizeCallbackUrl(undefined)).toBe("/");
  });
});
