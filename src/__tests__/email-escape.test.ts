import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { escapeHtml, sanitizeEmailUrl } from "@/server/email";

describe("email HTML escaping", () => {
  it("escapes anchor tag injection payloads", () => {
    const payload = `<a href="https://evil.example">Klik Promo</a>`;
    const escaped = escapeHtml(payload);

    expect(escaped).toBe(
      "&lt;a href=&quot;https://evil.example&quot;&gt;Klik Promo&lt;/a&gt;"
    );
    expect(escaped).not.toContain("<a ");
  });

  it("escapes script tags along with double and single quotes", () => {
    const payload = `<script>alert('xss' & "stolen")</script>`;
    const escaped = escapeHtml(payload);

    expect(escaped).toBe(
      "&lt;script&gt;alert(&#39;xss&#39; &amp; &quot;stolen&quot;)&lt;/script&gt;"
    );
    expect(escaped).not.toContain("<script>");
  });

  it("sanitizes unsafe CTA URLs in emails", () => {
    expect(sanitizeEmailUrl("javascript:alert('xss')")).not.toContain(
      "javascript:"
    );
    expect(sanitizeEmailUrl("https://solecraft.id/payment/SC-123")).toBe(
      "https://solecraft.id/payment/SC-123"
    );
  });
});
