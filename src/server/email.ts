import "server-only";
import { Resend } from "resend";
import { formatIDR } from "@/shared/utils/format-currency";

const EMAIL_FROM =
  process.env.EMAIL_FROM?.trim() || "SoleCraft <noreply@solecraft.id>";

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Escapes HTML special characters (`&`, `<`, `>`, `"`, `'`) to prevent
 * HTML/XSS injection inside transactional email templates.
 */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

function getSafeAppUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.BETTER_AUTH_URL ??
    "http://localhost:3000";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin;
    }
  } catch {
    // Fall back below
  }
  return "http://localhost:3000";
}

/**
 * Validates that a URL used in email CTA links strictly uses `http:` or `https:`.
 * Rejects `javascript:`, `data:`, or malformed strings by falling back to app origin.
 */
export function sanitizeEmailUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return getSafeAppUrl();

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    // Malformed URL falls through to fallback
  }

  return getSafeAppUrl();
}

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;
  return new Resend(apiKey);
}

interface BaseEmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

async function sendEmailSafely(payload: BaseEmailPayload): Promise<void> {
  const resend = getResendClient();

  if (!resend) {
    console.info(
      `[SoleCraft Email DEV-LOG] RESEND_API_KEY belum disetel.\nTo: ${payload.to}\nSubject: ${payload.subject}\n---\n${payload.text}\n---`
    );
    return;
  }

  try {
    const { error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });
    if (error) {
      const isUnverifiedDomain =
        error.name === "validation_error" &&
        error.message?.toLowerCase().includes("domain is not verified") &&
        EMAIL_FROM !== "SoleCraft <onboarding@resend.dev>" &&
        process.env.NODE_ENV !== "production";

      if (isUnverifiedDomain) {
        const retry = await resend.emails.send({
          from: "SoleCraft <onboarding@resend.dev>",
          to: payload.to,
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
        });
        if (retry.error) {
          console.error(
            "[SoleCraft Email] Resend fallback error:",
            retry.error
          );
        }
        return;
      }

      console.error("[SoleCraft Email] Resend API error:", error);
    }
  } catch (error) {
    console.error("[SoleCraft Email] Gagal mengirim email:", error);
  }
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  const safeTitle = escapeHtml(title);
  return `<!DOCTYPE html>
<html lang="id">
  <body style="margin:0;padding:24px;background-color:#F7F5F2;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#1F1D1A;">
    <div style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E8E3DC;border-radius:8px;overflow:hidden;">
      <div style="padding:24px 28px;border-bottom:1px solid #E8E3DC;background-color:#FFFFFF;">
        <p style="margin:0;font-size:18px;font-weight:700;letter-spacing:0.14em;color:#1F1D1A;">SOLECRAFT</p>
        <p style="margin:4px 0 0;font-size:10px;font-weight:600;letter-spacing:0.18em;color:#5C5751;">FOOTWEAR · 100% AUTHENTIC</p>
      </div>
      <div style="padding:28px;">
        <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:#1F1D1A;">${safeTitle}</h1>
        ${bodyHtml}
      </div>
      <div style="padding:18px 28px;border-top:1px solid #E8E3DC;background-color:#F7F5F2;font-size:12px;color:#6E6963;">
        <p style="margin:0;">SoleCraft Indonesia · Multi-Point Legit Check &amp; Pengiriman Double-Box.</p>
      </div>
    </div>
  </body>
</html>`;
}

export async function sendOrderCreatedEmail(params: {
  to: string;
  customerName: string;
  orderCode: string;
  totalAmount: number;
  items: Array<{ productName: string; sizeEu: string; quantity: number }>;
}): Promise<void> {
  const safeOrderUrl = sanitizeEmailUrl(
    `${getSafeAppUrl()}/payment/${encodeURIComponent(params.orderCode)}`
  );
  const safeOrderUrlAttr = escapeHtml(safeOrderUrl);
  const safeCustomerName = escapeHtml(params.customerName);
  const safeOrderCode = escapeHtml(params.orderCode);
  const safeTotal = escapeHtml(formatIDR(params.totalAmount));

  const itemsHtml = params.items
    .map(
      (i) =>
        `<li style="margin-bottom:6px;font-size:14px;color:#1F1D1A;">${escapeHtml(i.productName)} (EU ${escapeHtml(i.sizeEu)}) &times; ${i.quantity}</li>`
    )
    .join("");
  const itemsText = params.items
    .map((i) => `- ${i.productName} (EU ${i.sizeEu}) x ${i.quantity}`)
    .join("\n");

  await sendEmailSafely({
    to: params.to,
    subject: `Pesanan ${params.orderCode} Berhasil Dibuat — Menunggu Pembayaran`,
    html: wrapEmailLayout(
      `Pesanan ${params.orderCode} Diterima`,
      `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#6E6963;">Halo ${safeCustomerName}, stok ukuran pilihan Anda untuk pesanan <strong>${safeOrderCode}</strong> telah kami kunci selama 15 menit. Segera selesaikan pembayaran melalui Midtrans.</p>
       <ul style="margin:0 0 16px;padding-left:18px;">${itemsHtml}</ul>
       <p style="margin:0 0 20px;font-size:15px;font-weight:700;color:#1F1D1A;">Total Pembayaran: ${safeTotal}</p>
       <a href="${safeOrderUrlAttr}" style="display:inline-block;padding:12px 22px;background-color:#6E543E;color:#FFFFFF;text-decoration:none;border-radius:4px;font-size:13px;font-weight:600;">Lihat &amp; Bayar Pesanan</a>`
    ),
    text: `Halo ${params.customerName},\n\nPesanan ${params.orderCode} telah dibuat dengan total ${formatIDR(params.totalAmount)}.\n${itemsText}\n\nSelesaikan pembayaran di: ${safeOrderUrl}`,
  });
}

export async function sendOrderPaidEmail(params: {
  to: string;
  customerName: string;
  orderCode: string;
  totalAmount: number;
  paymentType?: string | null;
}): Promise<void> {
  const safeOrderUrl = sanitizeEmailUrl(
    `${getSafeAppUrl()}/account/orders/${encodeURIComponent(params.orderCode)}`
  );
  const safeOrderUrlAttr = escapeHtml(safeOrderUrl);
  const safeCustomerName = escapeHtml(params.customerName);
  const safeOrderCode = escapeHtml(params.orderCode);
  const safeTotal = escapeHtml(formatIDR(params.totalAmount));
  const safePaymentType = params.paymentType
    ? escapeHtml(params.paymentType.replace(/_/g, " ").toUpperCase())
    : null;

  await sendEmailSafely({
    to: params.to,
    subject: `Pembayaran Pesanan ${params.orderCode} Terkonfirmasi`,
    html: wrapEmailLayout(
      "Pembayaran Berhasil Dikonfirmasi",
      `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#6E6963;">Halo ${safeCustomerName}, pembayaran untuk pesanan <strong>${safeOrderCode}</strong> sebesar <strong>${safeTotal}</strong> telah kami terima${safePaymentType ? ` melalui ${safePaymentType}` : ""}.</p>
       <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#6E6963;">Tim SoleCraft sedang menyiapkan sepatu Anda untuk proses <strong>Multi-Point Legit Check</strong> dan pengemasan double-box.</p>
       <a href="${safeOrderUrlAttr}" style="display:inline-block;padding:12px 22px;background-color:#6E543E;color:#FFFFFF;text-decoration:none;border-radius:4px;font-size:13px;font-weight:600;">Pantau Status Pesanan</a>`
    ),
    text: `Halo ${params.customerName},\n\nPembayaran pesanan ${params.orderCode} sebesar ${formatIDR(params.totalAmount)} telah dikonfirmasi.\nPantau status pesanan Anda di: ${safeOrderUrl}`,
  });
}

export async function sendOrderShippedEmail(params: {
  to: string;
  customerName: string;
  orderCode: string;
  courier?: string | null;
  trackingNumber?: string | null;
}): Promise<void> {
  const safeOrderUrl = sanitizeEmailUrl(
    `${getSafeAppUrl()}/account/orders/${encodeURIComponent(params.orderCode)}`
  );
  const safeOrderUrlAttr = escapeHtml(safeOrderUrl);
  const safeCustomerName = escapeHtml(params.customerName);
  const safeOrderCode = escapeHtml(params.orderCode);
  const safeCourier = escapeHtml(params.courier || "Kurir Berasuransi");
  const safeTracking = escapeHtml(params.trackingNumber || "Sedang diperbarui");

  await sendEmailSafely({
    to: params.to,
    subject: `Pesanan ${params.orderCode} Sedang Dikirim`,
    html: wrapEmailLayout(
      "Sneaker Anda Dalam Perjalanan",
      `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#6E6963;">Halo ${safeCustomerName}, pesanan <strong>${safeOrderCode}</strong> telah lulus inspeksi keaslian dan diserahkan ke kurir.</p>
       <div style="margin:16px 0 20px;padding:14px 16px;background-color:#F7F5F2;border:1px solid #E8E3DC;border-radius:6px;font-size:14px;">
         <p style="margin:0 0 4px;"><strong>Kurir:</strong> ${safeCourier}</p>
         <p style="margin:0;"><strong>Nomor Resi:</strong> ${safeTracking}</p>
       </div>
       <a href="${safeOrderUrlAttr}" style="display:inline-block;padding:12px 22px;background-color:#6E543E;color:#FFFFFF;text-decoration:none;border-radius:4px;font-size:13px;font-weight:600;">Lacak Pesanan</a>`
    ),
    text: `Halo ${params.customerName},\n\nPesanan ${params.orderCode} telah dikirim.\nKurir: ${params.courier || "-"}\nNomor Resi: ${params.trackingNumber || "-"}\n\nLihat detail: ${safeOrderUrl}`,
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  userName?: string;
  resetUrl: string;
}): Promise<void> {
  const safeResetUrl = sanitizeEmailUrl(params.resetUrl);
  const safeResetUrlAttr = escapeHtml(safeResetUrl);
  const safeUserName = escapeHtml(params.userName || "Pelanggan SoleCraft");

  await sendEmailSafely({
    to: params.to,
    subject: "Atur Ulang Kata Sandi Akun SoleCraft Anda",
    html: wrapEmailLayout(
      "Permintaan Reset Kata Sandi",
      `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#6E6963;">Halo ${safeUserName}, kami menerima permintaan untuk mengatur ulang kata sandi akun Anda.</p>
       <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#6E6963;">Klik tombol di bawah ini untuk membuat kata sandi baru. Jika Anda tidak merasa meminta ini, abaikan email ini.</p>
       <a href="${safeResetUrlAttr}" style="display:inline-block;padding:12px 22px;background-color:#6E543E;color:#FFFFFF;text-decoration:none;border-radius:4px;font-size:13px;font-weight:600;">Atur Ulang Kata Sandi</a>
       <p style="margin:16px 0 0;font-size:12px;color:#6E6963;word-break:break-all;">Atau salin tautan ini: ${safeResetUrlAttr}</p>`
    ),
    text: `Halo ${params.userName || "Pelanggan SoleCraft"},\n\nGunakan tautan berikut untuk mengatur ulang kata sandi akun SoleCraft Anda:\n${safeResetUrl}\n\nAbaikan email ini jika Anda tidak memintanya.`,
  });
}

export async function sendVerificationEmail(params: {
  to: string;
  userName?: string;
  verificationUrl: string;
}): Promise<void> {
  const safeVerificationUrl = sanitizeEmailUrl(params.verificationUrl);
  const safeVerificationUrlAttr = escapeHtml(safeVerificationUrl);
  const safeUserName = escapeHtml(params.userName || "Pelanggan SoleCraft");

  await sendEmailSafely({
    to: params.to,
    subject: "Verifikasi Alamat Email Akun SoleCraft Anda",
    html: wrapEmailLayout(
      "Verifikasi Email Anda",
      `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#6E6963;">Halo ${safeUserName}, terima kasih telah mendaftar di SoleCraft.</p>
       <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#6E6963;">Klik tombol di bawah ini untuk memverifikasi alamat email Anda.</p>
       <a href="${safeVerificationUrlAttr}" style="display:inline-block;padding:12px 22px;background-color:#6E543E;color:#FFFFFF;text-decoration:none;border-radius:4px;font-size:13px;font-weight:600;">Verifikasi Email</a>`
    ),
    text: `Halo ${params.userName || "Pelanggan SoleCraft"},\n\nVerifikasi email Anda melalui tautan berikut:\n${safeVerificationUrl}`,
  });
}

export async function sendNewsletterWelcomeEmail(params: {
  to: string;
  voucherCode: string;
  unsubscribeToken: string;
}): Promise<void> {
  const appUrl = getSafeAppUrl();
  const safeShopUrl = sanitizeEmailUrl(`${appUrl}/products`);
  const safeUnsubscribeUrl = sanitizeEmailUrl(
    `${appUrl}/newsletter/unsubscribe?token=${encodeURIComponent(params.unsubscribeToken)}`
  );
  const safeShopUrlAttr = escapeHtml(safeShopUrl);
  const safeUnsubscribeUrlAttr = escapeHtml(safeUnsubscribeUrl);
  const safeVoucherCode = escapeHtml(params.voucherCode);

  await sendEmailSafely({
    to: params.to,
    subject: `Selamat Datang di SoleCraft — Kode Voucher ${params.voucherCode}`,
    html: wrapEmailLayout(
      "Selamat Datang di Komunitas SoleCraft",
      `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#6E6963;">Terima kasih telah berlangganan newsletter SoleCraft. Anda akan menjadi yang pertama mengetahui restock ukuran, kurasi Steal Deal, dan rilisan sneaker terbaru.</p>
       <div style="margin:18px 0;padding:16px 18px;background-color:#F7F5F2;border:1px solid #E8E3DC;border-radius:6px;text-align:center;">
         <p style="margin:0 0 6px;font-size:11px;font-weight:600;letter-spacing:0.12em;color:#5C5751;text-transform:uppercase;">KODE VOUCHER SELAMAT DATANG</p>
         <p style="margin:0;font-size:22px;font-weight:700;letter-spacing:0.14em;color:#6E543E;">${safeVoucherCode}</p>
         <p style="margin:6px 0 0;font-size:12px;color:#6E6963;">Potongan langsung Rp 150.000 untuk transaksi minimal Rp 1.000.000.</p>
       </div>
       <a href="${safeShopUrlAttr}" style="display:inline-block;padding:12px 22px;background-color:#6E543E;color:#FFFFFF;text-decoration:none;border-radius:4px;font-size:13px;font-weight:600;">Jelajahi Katalog Sneaker</a>
       <p style="margin:24px 0 0;font-size:11px;line-height:1.5;color:#6E6963;">Tidak ingin menerima email promo lagi? <a href="${safeUnsubscribeUrlAttr}" style="color:#6E543E;text-decoration:underline;">Berhenti berlangganan di sini</a>.</p>`
    ),
    text: `Selamat datang di komunitas SoleCraft!\n\nGunakan kode voucher ${params.voucherCode} untuk potongan Rp 150.000 (min. belanja Rp 1.000.000).\nBelanja sekarang: ${safeShopUrl}\n\nBerhenti berlangganan: ${safeUnsubscribeUrl}`,
  });
}
