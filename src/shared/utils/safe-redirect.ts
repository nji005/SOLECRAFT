const DEFAULT_ORIGIN = "http://localhost:3000";

/**
 * Sanitizes a user-supplied `callbackUrl` to prevent Open Redirect attacks.
 * Only allows same-origin relative paths starting with a single `/`.
 */
export function sanitizeCallbackUrl(
  rawUrl: string | null | undefined,
  allowedOrigin?: string
): string {
  if (!rawUrl) return "/";

  const trimmed = rawUrl.trim();
  if (!trimmed) return "/";

  // Reject backslashes (which browsers normalize to `/` in URLs) and control chars
  if (trimmed.includes("\\") || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return "/";
  }

  // Reject protocol-relative URLs like //evil.com
  if (trimmed.startsWith("//")) {
    return "/";
  }

  // Reject explicit non-http(s) schemes (e.g. javascript:, data:, vbscript:)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    if (!/^https?:\/\//i.test(trimmed)) {
      return "/";
    }
  }

  let baseOrigin = DEFAULT_ORIGIN;
  if (allowedOrigin) {
    try {
      const originUrl = new URL(allowedOrigin);
      if (originUrl.protocol === "http:" || originUrl.protocol === "https:") {
        baseOrigin = originUrl.origin;
      }
    } catch {
      return "/";
    }
  }

  try {
    const parsed = new URL(trimmed, baseOrigin);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.origin !== baseOrigin ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("//")
    ) {
      return "/";
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}
