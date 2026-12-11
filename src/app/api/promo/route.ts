import { NextRequest, NextResponse } from "next/server";
import { findPromo } from "@/lib/settings";

// POST /api/promo — { code } → { code, percent } if the code is active
export async function POST(req: NextRequest) {
  const { code } = await req.json().catch(() => ({}));
  const promo = await findPromo(typeof code === "string" ? code : null);
  if (!promo) return NextResponse.json({ error: "That code isn't valid" }, { status: 404 });
  return NextResponse.json({ code: promo.code.toUpperCase(), percent: promo.percent });
}
