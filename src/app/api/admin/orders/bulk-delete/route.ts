import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

// POST /api/admin/orders/bulk-delete — { ids: string[] }
// Deletes only the finished orders (delivered, paid or cancelled) among the given ids.
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { ids } = await req.json().catch(() => ({}));
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500 || !ids.every((x) => typeof x === "string")) {
    return NextResponse.json({ error: "Choose at least one order" }, { status: 400 });
  }
  const { count } = await db.order.deleteMany({
    where: {
      id: { in: ids },
      OR: [{ status: "delivered" }, { status: "cancelled" }, { paymentStatus: "paid" }],
    },
  });
  return NextResponse.json({ ok: true, deleted: count, skipped: ids.length - count });
}
