import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, ADMIN_EMAIL } from "@/lib/admin-auth";
import { getAdminPasswordHash, getSettings, saveSettings } from "@/lib/settings";

const money = z.coerce.number().min(0).max(1_000_000_000);
const schema = z
  .object({
    storeName: z.string().trim().min(1).max(80),
    tagline: z.string().trim().max(120),
    contactEmail: z.string().trim().email(),
    phone: z.string().trim().max(40),
    whatsapp: z.string().trim().max(40),
    instagram: z.string().trim().max(60).transform((v) => v.replace(/^@/, "")),
    address: z.string().trim().max(200),
    hours: z.string().trim().max(400),
    replyTime: z.string().trim().max(60),
    freeShippingThreshold: money,
    flatShippingRate: money,
    taxRate: z.coerce.number().min(0).max(100),
    lowStockThreshold: z.coerce.number().int().min(0).max(10_000),
    announcementEnabled: z.boolean(),
    announcement: z.string().trim().max(160),
    promoCodes: z
      .array(
        z.object({
          code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,24}$/, "Codes use 3–24 letters, numbers, - or _"),
          percent: z.coerce.number().min(1).max(90),
          active: z.boolean(),
        })
      )
      .max(50),
    mobileMoneyEnabled: z.boolean(),
    mobileMoneyNumber: z.string().trim().max(40),
    mobileMoneyName: z.string().trim().max(80),
    bankEnabled: z.boolean(),
    bankDetails: z.string().trim().max(500),
    codEnabled: z.boolean(),
  })
  .partial();

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return NextResponse.json({
    settings: await getSettings(),
    admin: { email: ADMIN_EMAIL, customPassword: Boolean(await getAdminPasswordHash()) },
  });
}

export async function PUT(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: `${issue.path.join(".") || "settings"}: ${issue.message}` }, { status: 400 });
  }
  const codes = parsed.data.promoCodes?.map((p) => p.code) ?? [];
  if (new Set(codes).size !== codes.length) {
    return NextResponse.json({ error: "Promo codes must be unique" }, { status: 400 });
  }
  return NextResponse.json({ settings: await saveSettings(parsed.data) });
}
