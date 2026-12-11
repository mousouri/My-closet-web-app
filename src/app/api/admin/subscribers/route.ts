import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const subscribers = await db.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ subscribers });
}

// DELETE /api/admin/subscribers — { id }
export async function DELETE(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await req.json().catch(() => ({}));
  if (typeof id !== "string") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  await db.newsletterSubscriber.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
