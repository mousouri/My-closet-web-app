import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentCustomer } from "@/lib/customer-auth";

// POST /api/account/orders/claim — { number }
// Attaches a guest order to the signed-in account when the order's email matches.
export async function POST(req: NextRequest) {
  const user = await getCurrentCustomer();
  if (!user) return NextResponse.json({ error: "Please sign in first" }, { status: 401 });
  const { number } = await req.json().catch(() => ({}));
  const wanted = typeof number === "string" ? number.trim().toUpperCase() : "";
  if (!wanted) return NextResponse.json({ error: "Enter your order number" }, { status: 400 });

  const order = await db.order.findUnique({ where: { number: wanted } });
  // Same message for "not found" and "different email" so order numbers can't be probed.
  if (!order || order.email.trim().toLowerCase() !== user.email.toLowerCase()) {
    return NextResponse.json({ error: "We couldn't find an order with that number for your email address" }, { status: 404 });
  }
  if (order.userId && order.userId !== user.id) {
    return NextResponse.json({ error: "This order is already linked to another account" }, { status: 409 });
  }
  if (order.userId === user.id) return NextResponse.json({ ok: true, already: true });

  await db.order.update({ where: { id: order.id }, data: { userId: user.id } });
  return NextResponse.json({ ok: true });
}
