import { NextRequest, NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE, appUrl, failRedirect, newState, providers } from "@/lib/oauth";

// GET /api/account/oauth/apple — start Sign in with Apple
export async function GET(req: NextRequest) {
  if (!providers.apple()) return failRedirect(req, "apple_not_configured");
  const state = newState();
  const params = new URLSearchParams({
    client_id: process.env.APPLE_CLIENT_ID!,
    redirect_uri: `${appUrl(req)}/api/account/oauth/apple/callback`,
    response_type: "code",
    response_mode: "form_post",
    scope: "name email",
    state,
  });
  const res = NextResponse.redirect(`https://appleid.apple.com/auth/authorize?${params}`);
  // Apple posts the callback cross-site, so the state cookie must be SameSite=None (https only).
  res.cookies.set(OAUTH_STATE_COOKIE, state, { httpOnly: true, sameSite: "none", secure: true, path: "/", maxAge: 600 });
  return res;
}
