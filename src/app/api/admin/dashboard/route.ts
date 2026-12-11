import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { getSettings } from "@/lib/settings";

const DAY = 24 * 60 * 60 * 1000;

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const settings = await getSettings();
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29); // 30 days incl. today
  const prevStart = new Date(start.getTime() - 30 * DAY);

  const [
    productCount,
    activeProductCount,
    draftProductCount,
    accountCount,
    orderEmails,
    allOrders,
    statusGroups,
    lowStock,
    outOfStock,
    recentOrders,
    newMessages,
    subscriberCount,
    topItems,
  ] = await Promise.all([
    db.product.count(),
    db.product.count({ where: { status: "active" } }),
    db.product.count({ where: { status: "draft" } }),
    db.user.count({ where: { role: "customer" } }),
    db.order.findMany({ distinct: ["email"], select: { email: true } }),
    db.order.findMany({
      where: { createdAt: { gte: prevStart } },
      select: { total: true, status: true, createdAt: true },
    }),
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    db.product.findMany({
      where: { stock: { lte: settings.lowStockThreshold, gt: 0 }, status: { not: "archived" } },
      orderBy: { stock: "asc" },
      take: 6,
      select: { id: true, name: true, slug: true, stock: true, status: true, image: true },
    }),
    db.product.count({ where: { stock: 0, status: { not: "archived" } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { items: true } }),
    db.contactMessage.count({ where: { status: "new" } }),
    db.newsletterSubscriber.count(),
    db.orderItem.groupBy({
      by: ["productId", "name", "image"],
      where: { order: { status: { not: "cancelled" } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
  ]);

  const counted = allOrders.filter((o) => o.status !== "cancelled");
  const current = counted.filter((o) => o.createdAt >= start);
  const previous = counted.filter((o) => o.createdAt < start);
  const sum = (list: typeof counted) => list.reduce((s, o) => s + o.total, 0);

  // Daily revenue/orders for the last 30 days
  const daily = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(start.getTime() + i * DAY);
    return { date: d.toISOString().slice(0, 10), revenue: 0, orders: 0 };
  });
  for (const o of current) {
    const key = new Date(o.createdAt.getFullYear(), o.createdAt.getMonth(), o.createdAt.getDate());
    const idx = Math.round((key.getTime() - start.getTime()) / DAY);
    if (daily[idx]) {
      daily[idx].revenue += o.total;
      daily[idx].orders += 1;
    }
  }

  const allTimeRevenue = await db.order.aggregate({ where: { status: { not: "cancelled" } }, _sum: { total: true } });
  const orderCount = await db.order.count();

  return NextResponse.json({
    stats: {
      revenue30: sum(current),
      revenuePrev30: sum(previous),
      orders30: current.length,
      ordersPrev30: previous.length,
      avgOrder30: current.length ? sum(current) / current.length : 0,
      revenueAllTime: allTimeRevenue._sum.total ?? 0,
      orderCount,
      customerCount: new Set([...orderEmails.map((o) => o.email.toLowerCase())]).size,
      accountCount,
      productCount,
      activeProductCount,
      draftProductCount,
      lowStockCount: lowStock.length,
      outOfStock,
      newMessages,
      subscriberCount,
      pendingOrders: statusGroups.find((g) => g.status === "pending")?._count._all ?? 0,
    },
    daily,
    statusBreakdown: statusGroups.map((g) => ({ status: g.status, count: g._count._all })),
    topProducts: topItems.map((t) => ({ productId: t.productId, name: t.name, image: t.image, sold: t._sum.quantity ?? 0 })),
    lowStock,
    recentOrders,
  });
}
