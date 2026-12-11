import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// POST /api/newsletter — subscribe an email (idempotent)
export async function POST(req: NextRequest) {
  const { email } = await req.json().catch(() => ({}));
  if (typeof email !== "string" || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
    return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
  }
  const normalized = email.trim().toLowerCase();
  const existing = await db.newsletterSubscriber.findUnique({ where: { email: normalized } });
  if (!existing) await db.newsletterSubscriber.create({ data: { email: normalized } });
  return NextResponse.json({ ok: true, alreadySubscribed: Boolean(existing) });
}
