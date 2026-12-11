import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_EMAIL,
  ADMIN_COOKIE,
  adminCookieOptions,
  createAdminSessionToken,
  verifyAdminPassword,
} from "@/lib/admin-auth";

// Simple brute-force guard: 5 failed attempts per client locks it out for 15 minutes.
// In-memory, so it resets on restart and is per server instance.
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; first: number }>();

function clientKey(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

export async function POST(req: NextRequest) {
  const key = clientKey(req);
  const now = Date.now();
  const record = failures.get(key);
  if (record && now - record.first > LOCK_MS) failures.delete(key);
  const current = failures.get(key);
  if (current && current.count >= MAX_ATTEMPTS) {
    const minutes = Math.ceil((LOCK_MS - (now - current.first)) / 60000);
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (email !== ADMIN_EMAIL || !(await verifyAdminPassword(password))) {
    const next = { count: (current?.count ?? 0) + 1, first: current?.first ?? now };
    failures.set(key, next);
    const left = MAX_ATTEMPTS - next.count;
    return NextResponse.json(
      {
        error:
          left > 0
            ? `Email or password is incorrect. ${left} attempt${left === 1 ? "" : "s"} left.`
            : "Too many attempts. Try again in 15 minutes.",
      },
      { status: left > 0 ? 401 : 429 }
    );
  }

  failures.delete(key);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, createAdminSessionToken(), adminCookieOptions());
  return res;
}
