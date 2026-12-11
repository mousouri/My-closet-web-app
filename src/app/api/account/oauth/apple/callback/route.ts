import { NextRequest } from "next/server";
import {
  OAUTH_STATE_COOKIE,
  appUrl,
  appleClientSecret,
  completeOAuthLogin,
  failRedirect,
  jwtPayload,
  providers,
} from "@/lib/oauth";

// POST /api/account/oauth/apple/callback — Apple form-posts code, state and (first time only) user
export async function POST(req: NextRequest) {
  if (!providers.apple()) return failRedirect(req, "apple_not_configured");
  const form = await req.formData();
  const code = form.get("code");
  const state = form.get("state");
  if (typeof code !== "string" || !state || state !== req.cookies.get(OAUTH_STATE_COOKIE)?.value) {
    return failRedirect(req, "oauth_failed");
  }

  try {
    const tokenRes = await fetch("https://appleid.apple.com/auth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.APPLE_CLIENT_ID!,
        client_secret: appleClientSecret(),
        code,
        grant_type: "authorization_code",
        redirect_uri: `${appUrl(req)}/api/account/oauth/apple/callback`,
      }),
    });
    const tokens = await tokenRes.json();
    if (!tokenRes.ok || !tokens.id_token) return failRedirect(req, "oauth_failed");

    // The id_token came straight from Apple's token endpoint over TLS.
    const claims = jwtPayload<{ email?: string; email_verified?: boolean | string; aud?: string }>(tokens.id_token);
    if (claims.aud !== process.env.APPLE_CLIENT_ID) return failRedirect(req, "oauth_failed");
    if (!claims.email || String(claims.email_verified) === "false") return failRedirect(req, "email_unverified");

    // Apple only sends the user's name on the very first sign-in.
    let name: string | null = null;
    const userField = form.get("user");
    if (typeof userField === "string") {
      try {
        const u = JSON.parse(userField);
        name = [u?.name?.firstName, u?.name?.lastName].filter(Boolean).join(" ") || null;
      } catch {}
    }
    return completeOAuthLogin(req, claims.email, name);
  } catch {
    return failRedirect(req, "oauth_failed");
  }
}
