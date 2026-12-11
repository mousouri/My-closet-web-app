import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id } = await params;
    const body = await req.json();
    const current = await db.order.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    const now = new Date();

    // Payment timestamp: keep the first time it was marked paid; clear if un-paid.
    const paidAt =
      body.paymentStatus === undefined ? undefined : body.paymentStatus === "paid" ? current.paidAt ?? now : null;

    // Fulfilment timestamps follow the status, so customers see real dates.
    const stamps: { shippedAt?: Date | null; deliveredAt?: Date | null; cancelledAt?: Date | null } = {};
    if (body.status !== undefined && body.status !== current.status) {
      const s = body.status as string;
      stamps.shippedAt = s === "shipped" || s === "delivered" ? current.shippedAt ?? now : s === "cancelled" ? current.shippedAt : null;
      stamps.deliveredAt = s === "delivered" ? current.deliveredAt ?? now : null;
      stamps.cancelledAt = s === "cancelled" ? now : null;
    }

    const order = await db.order.update({
      where: { id },
      data: {
        status: body.status,
        paymentStatus: body.paymentStatus,
        paymentProvider: body.paymentProvider,
        paymentReference: body.paymentReference,
        paidAt,
        ...stamps,
      },
      include: { items: true, user: { select: { id: true, name: true, email: true } } },
    });

    return NextResponse.json({ order });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
