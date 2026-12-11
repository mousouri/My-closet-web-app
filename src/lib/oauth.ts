import { createPrivateKey, createSign, randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { CUSTOMER_COOKIE, createSessionToken, sessionCookieOptions } from "@/lib/customer-auth";

/*
 * Google & Apple sign-in (OAuth 2.0 / OpenID Connect authorization-code flow).
 * Each provider is enabled only when its environment variables are set:
 *
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
 *   APPLE_CLIENT_ID (Services ID), APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY (.p8 contents)
 *
 * Redirect URIs to register with each provider:
 *   <APP_URL>/api/account/oauth/google/callback
 *   <APP_URL>/api/account/oauth/apple/callback   (Apple requires https)
 */

export const OAUTH_STATE_COOKIE = "yc_oauth_state";

export const providers = {
  google: () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  apple: () =>
    Boolean(
      process.env.APPLE_CLIENT_ID && process.env.APPLE_TEAM_ID && process.env.APPLE_KEY_ID && process.env.APPLE_PRIVATE_KEY
    ),
};

export function appUrl(req: NextRequest) {
  return (process.env.APP_URL ?? req.nextUrl.origin).replace(/\/$/, "");
}

export function newState() {
  return randomBytes(24).toString("hex");
}

/** Redirect back to the account page with an error flag the page can show. */
export function failRedirect(req: NextRequest, reason: string) {
  const res = NextResponse.redirect(`${appUrl(req)}/account?error=${encodeURIComponent(reason)}`, 303);
  res.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}

/** Find or create the customer for a verified provider email, then sign them in. */
export async function completeOAuthLogin(req: NextRequest, email: string, name: string | null) {
  const normalized = email.trim().toLowerCase();
  const user =
    (await db.user.findUnique({ where: { email: normalized } })) ??
    (await db.user.create({ data: { email: normalized, name: name || null } }));
  if (!user.name && name) await db.user.update({ where: { id: user.id }, data: { name } });

  const res = NextResponse.redirect(`${appUrl(req)}/account?welcome=1`, 303);
  res.cookies.set(CUSTOMER_COOKIE, createSessionToken(user.id), sessionCookieOptions());
  res.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}

/** Apple's client secret is a short-lived ES256 JWT signed with the .p8 key. */
export function appleClientSecret() {
  const now = Math.floor(Date.now() / 1000);
  const b64 = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const head = b64({ alg: "ES256", kid: process.env.APPLE_KEY_ID });
  const body = b64({
    iss: process.env.APPLE_TEAM_ID,
    iat: now,
    exp: now + 300,
    aud: "https://appleid.apple.com",
    sub: process.env.APPLE_CLIENT_ID,
  });
  const key = createPrivateKey((process.env.APPLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"));
  const signature = createSign("SHA256").update(`${head}.${body}`).sign({ key, dsaEncoding: "ieee-p1363" });
  return `${head}.${body}.${signature.toString("base64url")}`;
}

/** Decode a JWT payload. Only used on tokens received directly from the provider over TLS. */
export function jwtPayload<T>(token: string): T {
  return JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")) as T;
}
