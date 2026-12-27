import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/server/auth";
import {
  deleteCloudinaryImage,
  generateUploadSignature,
  isCloudinaryConfigured,
} from "@/server/cloudinary";

const ALLOWED_FOLDERS = [
  "solecraft/products",
  "solecraft/banners",
  "solecraft/brands",
  "solecraft/legit-check",
] as const;

const signatureRequestSchema = z.object({
  folder: z.enum(ALLOWED_FOLDERS).default("solecraft/products"),
});

const deleteRequestSchema = z.object({
  publicId: z.string().min(1),
});

async function assertAdmin() {
  const session = await getServerSession();
  if (!session?.user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (session.user.role !== "ADMIN") {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { session };
}

export async function POST(request: NextRequest) {
  const authCheck = await assertAdmin();
  if ("error" in authCheck) return authCheck.error;

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloudinary credentials are not configured in .env yet (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).",
      },
      { status: 503 }
    );
  }

  try {
    const rawBody = await request.json().catch(() => ({}));
    const parsed = signatureRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid upload folder" },
        { status: 400 }
      );
    }

    const payload = generateUploadSignature(parsed.data.folder);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[POST /api/upload/signature] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate upload signature" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const authCheck = await assertAdmin();
  if ("error" in authCheck) return authCheck.error;

  try {
    const rawBody = await request.json();
    const parsed = deleteRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "publicId is required" },
        { status: 400 }
      );
    }

    await deleteCloudinaryImage(parsed.data.publicId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[DELETE /api/upload/signature] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete image" },
      { status: 500 }
    );
  }
}
