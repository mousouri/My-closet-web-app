import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { toPublicSettings } from "@/lib/settings-shared";

// GET /api/settings — storefront-safe store settings
export async function GET() {
  return NextResponse.json({ settings: toPublicSettings(await getSettings()) });
}
