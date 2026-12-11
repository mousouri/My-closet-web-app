import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, verifyAdminPassword } from "@/lib/admin-auth";
import { hashPassword } from "@/lib/customer-auth";
import { setAdminPasswordHash } from "@/lib/settings";

// PUT /api/admin/settings/password — { current, next }
export async function PUT(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { current, next } = await req.json().catch(() => ({}));
  if (typeof current !== "string" || !(await verifyAdminPassword(current))) {
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
  }
  if (typeof next !== "string" || next.length < 10) {
    return NextResponse.json({ error: "New password must be at least 10 characters" }, { status: 400 });
  }
  await setAdminPasswordHash(hashPassword(next));
  return NextResponse.json({ ok: true });
}
