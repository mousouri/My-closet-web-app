import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

const STATUSES = ["new", "read", "replied"];

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const messages = await db.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ messages });
}

// PATCH /api/admin/messages — { id, status }
export async function PATCH(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id, status } = await req.json().catch(() => ({}));
  if (typeof id !== "string" || !STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const message = await db.contactMessage.update({ where: { id }, data: { status } });
  return NextResponse.json({ message });
}

// DELETE /api/admin/messages — { id }
export async function DELETE(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await req.json().catch(() => ({}));
  if (typeof id !== "string") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  await db.contactMessage.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
