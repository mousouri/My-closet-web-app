import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { findPromo, getSettings } from "@/lib/settings";
import { PAYMENT_METHODS, computeTotals, enabledPaymentMethods, type PaymentMethod } from "@/lib/settings-shared";

// POST /api/orders — create an order from the cart payload.
// Prices, shipping, tax and discounts are recalculated here from the database
// and store settings; totals sent by the browser are ignored.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { items, email, shipping, promoCode, paymentMethod } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }
    if (!email || !shipping?.fullName || !shipping?.line1 || !shipping?.city) {
      return NextResponse.json({ error: "Missing shipping details" }, { status: 400 });
    }

    const ids = [...new Set(items.map((it: Record<string, unknown>) => String(it.productId)))];
    const products = await db.product.findMany({ where: { id: { in: ids }, status: "active" } });
    const byId = new Map(products.map((p) => [p.id, p]));

    const lines: {
      productId: string;
      name: string;
      slug: string;
      image: string;
      price: number;
      quantity: number;
      size: string | null;
      color: string | null;
    }[] = [];
    for (const it of items as Record<string, unknown>[]) {
      const product = byId.get(String(it.productId));
      const quantity = Math.max(1, Math.min(99, Math.floor(Number(it.quantity) || 1)));
      if (!product) {
        return NextResponse.json({ error: `"${String(it.name ?? "An item")}" is no longer available` }, { status: 409 });
      }
      lines.push({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        image: product.image,
        price: product.price,
        quantity,
        size: it.size ? String(it.size) : null,
        color: it.color ? String(it.color) : null,
      });
    }

    const settings = await getSettings();
    if (!enabledPaymentMethods(settings).includes(paymentMethod as PaymentMethod)) {
      return NextResponse.json({ error: "Please choose a payment method" }, { status: 400 });
    }
    const method = paymentMethod as PaymentMethod;
    const promo = await findPromo(promoCode);
    const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const totals = computeTotals(subtotal, promo?.percent ?? 0, settings);

    const number = `YC-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`;

    // Link the order to the signed-in customer so it appears in their account.
    const customer = await getCurrentCustomer();

    const order = await db.order.create({
      data: {
        number,
        email: String(email).trim(),
        userId: customer?.id ?? null,
        // Payment happens off-site (mobile money, bank, cash) and is confirmed in Admin → Orders.
        status: "pending",
        paymentStatus: method === "cod" ? "unpaid" : "pending",
        paymentProvider: PAYMENT_METHODS[method].label,
        total: totals.total,
        subtotal: totals.subtotal,
        shipping: totals.shipping,
        tax: totals.tax,
        discount: totals.discount,
        shippingName: shipping.fullName,
        shippingLine1: shipping.line1,
        shippingLine2: shipping.line2 ?? null,
        shippingCity: shipping.city,
        shippingState: shipping.state ?? null,
        shippingPostal: shipping.postalCode ? String(shipping.postalCode) : "",
        shippingCountry: shipping.country ?? "Tanzania",
        shippingPhone: shipping.phone ? String(shipping.phone).slice(0, 40) : null,
        items: { create: lines },
      },
      include: { items: true },
    });

    return NextResponse.json({ order });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

// GET /api/orders?number=... — look up a single order (order confirmation page).
// Order history lives at /api/account/me and requires signing in.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const number = searchParams.get("number");
  if (!number) return NextResponse.json({ error: "Order number required" }, { status: 400 });
  const order = await db.order.findUnique({
    where: { number },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ order });
}
