import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { searchProductsQuick } from "@/server/services/product.service";

const searchQuerySchema = z.object({
  q: z.string().trim().max(100).default(""),
  limit: z.coerce.number().int().min(1).max(12).default(6),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = searchQuerySchema.safeParse({
      q: searchParams.get("q") ?? "",
      limit: searchParams.get("limit") ?? 6,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid search query", items: [] },
        { status: 400 }
      );
    }

    if (parsed.data.q.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const items = await searchProductsQuick(parsed.data.q, parsed.data.limit);
    return NextResponse.json({ items });
  } catch (error) {
    console.error("[GET /api/search] Error:", error);
    return NextResponse.json(
      { error: "Search failed", items: [] },
      { status: 500 }
    );
  }
}
