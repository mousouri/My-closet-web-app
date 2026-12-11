import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentCustomer } from "@/lib/customer-auth";

// GET /api/account/me — the signed-in customer and their orders
export async function GET() {
  const user = await getCurrentCustomer();
  if (!user) return NextResponse.json({ user: null, orders: [] });
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });
  return NextResponse.json({ user, orders });
}
