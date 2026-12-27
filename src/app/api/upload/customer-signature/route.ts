import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/server/auth";
import { db } from "@/server/db";
import {
  generateUploadSignature,
  isCloudinaryConfigured,
} from "@/server/cloudinary";

const CUSTOMER_ALLOWED_FOLDERS = [
  "solecraft/returns",
  "solecraft/reviews",
] as const;

const customerSignatureRequestSchema = z.object({
  folder: z.enum(CUSTOMER_ALLOWED_FOLDERS),
  orderId: z.string().trim().min(1, "orderId wajib diisi"),
});

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk mengunggah foto." },
      { status: 401 }
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = customerSignatureRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Permintaan signature unggah foto tidak valid.",
      },
      { status: 400 }
    );
  }

  // Strictly verify ownership and DELIVERED status before signing upload
  const order = await db.order.findFirst({
    where: {
      id: parsed.data.orderId,
      userId: session.user.id,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!order) {
    return NextResponse.json(
      { error: "Pesanan tidak ditemukan atau bukan milik akun Anda." },
      { status: 403 }
    );
  }

  if (order.status !== "DELIVERED") {
    return NextResponse.json(
      {
        error:
          "Unggah foto hanya diizinkan untuk pesanan yang telah berstatus Selesai Diterima (DELIVERED).",
      },
      { status: 403 }
    );
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Layanan unggah foto Cloudinary belum dikonfigurasi pada server ini.",
        code: "CLOUDINARY_UNCONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const payload = generateUploadSignature(parsed.data.folder, {
      allowedFormats: "jpg,jpeg,png,webp",
    });
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[POST /api/upload/customer-signature] Error:", error);
    return NextResponse.json(
      { error: "Gagal membuat signature unggah foto." },
      { status: 500 }
    );
  }
}
