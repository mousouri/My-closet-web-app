import { NextRequest, NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE, appUrl, failRedirect, newState, providers } from "@/lib/oauth";

// GET /api/account/oauth/google — start Google sign-in
export async function GET(req: NextRequest) {
  if (!providers.google()) return failRedirect(req, "google_not_configured");
  const state = newState();
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${appUrl(req)}/api/account/oauth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  res.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
