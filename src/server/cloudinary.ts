import "server-only";
import { v2 as cloudinary } from "cloudinary";

const cloudName =
  process.env.CLOUDINARY_CLOUD_NAME?.trim() ||
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ||
  "";
const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || "";
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || "";

if (cloudName && apiKey && apiSecret) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(cloudName && apiKey && apiSecret);
}

export interface CloudinarySignaturePayload {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
  allowedFormats?: string;
}

export function generateUploadSignature(
  folder = "solecraft/products",
  options?: { allowedFormats?: string }
): CloudinarySignaturePayload {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env."
    );
  }

  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign: Record<string, string | number> = {
    timestamp,
    folder,
  };
  if (options?.allowedFormats) {
    paramsToSign.allowed_formats = options.allowedFormats;
  }

  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    signature,
    timestamp,
    cloudName,
    apiKey,
    folder,
    ...(options?.allowedFormats
      ? { allowedFormats: options.allowedFormats }
      : {}),
  };
}

export async function deleteCloudinaryImage(publicId: string): Promise<void> {
  if (!publicId || !isCloudinaryConfigured()) return;
  // Never attempt to delete local static stitch paths
  if (publicId.startsWith("local/") || publicId.startsWith("/images/")) return;

  try {
    await cloudinary.uploader.destroy(publicId, { invalidate: true });
  } catch (error) {
    console.error("[deleteCloudinaryImage] Failed for", publicId, error);
  }
}
