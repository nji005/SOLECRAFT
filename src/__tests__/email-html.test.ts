import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { escapeHtml, sanitizeEmailUrl } from "@/server/email";

describe("escapeHtml", () => {
  it("escapes all critical HTML characters to prevent injection", () => {
    expect(escapeHtml(`<script>alert("xss")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );
    expect(escapeHtml(`A & B 'single' "double"`)).toBe(
      "A &amp; B &#39;single&#39; &quot;double&quot;"
    );
  });

  it("preserves safe sneaker names and Indonesian prose unchanged", () => {
    expect(escapeHtml("Air Jordan 1 Retro Low OG Mocha — EU 42")).toBe(
      "Air Jordan 1 Retro Low OG Mocha — EU 42"
    );
  });
});

describe("sanitizeEmailUrl", () => {
  it("allows valid http and https URLs", () => {
    expect(
      sanitizeEmailUrl("https://solecraft.id/account/orders/SC-20261227-1001")
    ).toBe("https://solecraft.id/account/orders/SC-20261227-1001");
    expect(sanitizeEmailUrl("http://localhost:3000/reset-password?t=123")).toBe(
      "http://localhost:3000/reset-password?t=123"
    );
  });

  it("rejects javascript:, data:, and malformed URLs", () => {
    expect(sanitizeEmailUrl("javascript:alert(1)")).toMatch(/^https?:\/\//);
    expect(sanitizeEmailUrl("javascript:alert(1)")).not.toContain("javascript:");
    expect(sanitizeEmailUrl("data:text/html,<script>alert(1)</script>")).not.toContain(
      "data:"
    );
    expect(sanitizeEmailUrl("not-a-valid-url")).toMatch(/^https?:\/\//);
  });
});
