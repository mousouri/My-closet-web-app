import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { CUSTOMER_COOKIE, createSessionToken, sessionCookieOptions, verifyPassword } from "@/lib/customer-auth";

// POST /api/account/login — { email, password }
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const user = email ? await db.user.findUnique({ where: { email } }) : null;
  if (!user || !verifyPassword(password, user.password)) {
    return NextResponse.json({ error: "Email or password is incorrect" }, { status: 401 });
  }

  const res = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  res.cookies.set(CUSTOMER_COOKIE, createSessionToken(user.id), sessionCookieOptions());
  return res;
}
