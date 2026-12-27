import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { getServerSession } from "@/server/auth";

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const subscribers = await db.newsletterSubscriber.findMany({
    where: { isSubscribed: true },
    orderBy: { createdAt: "desc" },
    select: {
      email: true,
      createdAt: true,
    },
  });

  const header = "email,subscribed_at";
  const rows = subscribers.map(
    (s) =>
      `${escapeCsvCell(s.email)},${escapeCsvCell(s.createdAt.toISOString())}`
  );
  const csvContent = `\uFEFF${[header, ...rows].join("\r\n")}`;

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="solecraft-newsletter-subscribers.csv"',
      "Cache-Control": "no-store",
    },
  });
}
