import { NextRequest } from "next/server";
import { OAUTH_STATE_COOKIE, appUrl, completeOAuthLogin, failRedirect, providers } from "@/lib/oauth";

// GET /api/account/oauth/google/callback — Google redirects here with ?code&state
export async function GET(req: NextRequest) {
  if (!providers.google()) return failRedirect(req, "google_not_configured");
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  if (!code || !state || state !== req.cookies.get(OAUTH_STATE_COOKIE)?.value) {
    return failRedirect(req, "oauth_failed");
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${appUrl(req)}/api/account/oauth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    const tokens = await tokenRes.json();
    if (!tokenRes.ok || !tokens.access_token) return failRedirect(req, "oauth_failed");

    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = await profileRes.json();
    if (!profile.email || profile.email_verified === false) return failRedirect(req, "email_unverified");

    return completeOAuthLogin(req, profile.email, profile.name ?? null);
  } catch {
    return failRedirect(req, "oauth_failed");
  }
}
