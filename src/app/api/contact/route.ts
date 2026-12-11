import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const schema = z.object({
  name: z.string().trim().min(2, "Please tell us your name").max(120),
  email: z.string().trim().email("Please enter a valid email").max(200),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  topic: z.enum(["order", "sizing", "returns", "styling", "other"]),
  orderRef: z.string().trim().max(60).optional().or(z.literal("")),
  message: z.string().trim().min(10, "Please write a little more (10+ characters)").max(4000),
  // Honeypot: real people never fill this hidden field.
  website: z.string().optional(),
});

// POST /api/contact — store a customer message for the team
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(
      parsed.error.issues.map((i) => [String(i.path[0] ?? "form"), i.message])
    );
    return NextResponse.json({ error: "Please check the form", fieldErrors }, { status: 400 });
  }

  const { website, phone, orderRef, ...data } = parsed.data;
  if (website) return NextResponse.json({ ok: true }); // silently drop bots

  const message = await db.contactMessage.create({
    data: { ...data, phone: phone || null, orderRef: orderRef || null },
  });
  return NextResponse.json({ ok: true, id: message.id });
}
