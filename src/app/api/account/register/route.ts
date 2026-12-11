import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { CUSTOMER_COOKIE, createSessionToken, hashPassword, sessionCookieOptions } from "@/lib/customer-auth";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Please enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(200),
});

// POST /api/account/register — create a customer account and sign in
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0] ?? "form"), i.message]));
    return NextResponse.json({ error: "Please check the form", fieldErrors }, { status: 400 });
  }
  const { name, email, password } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists", fieldErrors: { email: "This email already has an account — try signing in" } },
      { status: 409 }
    );
  }

  const user = await db.user.create({ data: { name, email, password: hashPassword(password) } });
  const res = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  res.cookies.set(CUSTOMER_COOKIE, createSessionToken(user.id), sessionCookieOptions());
  return res;
}
