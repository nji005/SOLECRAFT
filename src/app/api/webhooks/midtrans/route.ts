import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleMidtransWebhookNotification } from "@/server/services/order.service";

const midtransWebhookSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.string().min(1),
  gross_amount: z.union([z.string(), z.number()]).transform((v) => String(v)),
  signature_key: z.string().min(1),
  transaction_status: z.string().min(1),
  fraud_status: z.string().optional(),
  transaction_id: z.string().optional(),
  payment_type: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = midtransWebhookSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Malformed Midtrans webhook payload" },
        { status: 400 }
      );
    }

    const result = await handleMidtransWebhookNotification(parsed.data);
    return NextResponse.json(
      { message: result.message },
      { status: result.status }
    );
  } catch (error) {
    console.error("[POST /api/webhooks/midtrans] Error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
