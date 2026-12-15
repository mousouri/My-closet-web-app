import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeProduct } from "@/lib/serialize";

// GET /api/products — list products with filters
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const collection = searchParams.get("collection");
  const q = searchParams.get("q")?.toLowerCase();
  const featured = searchParams.get("featured") === "true";
  const newArrival = searchParams.get("new") === "true";
  const sort = searchParams.get("sort") ?? "featured";
  const minPrice = Number(searchParams.get("minPrice") ?? "0");
  const maxPrice = Number(searchParams.get("maxPrice") ?? "0");
  const limit = Number(searchParams.get("limit") ?? "0");
  const size = searchParams.get("size");
  const color = searchParams.get("color")?.toLowerCase();

  const where: Record<string, unknown> = { status: "active" };
  if (category) {
    const cat = await db.category.findUnique({ where: { slug: category } });
    if (cat) where.categoryId = cat.id;
  }
  if (collection) {
    const col = await db.collection.findUnique({ where: { slug: collection } });
    if (col) where.collections = { some: { collectionId: col.id } };
  }
  if (featured) where.featured = true;
  if (newArrival) where.newArrival = true;
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }
  if (minPrice || maxPrice) {
    where.price = { gte: minPrice || undefined, lte: maxPrice || undefined };
  }

  const orderBy: Record<string, string> =
    sort === "price-asc" ? { price: "asc" }
    : sort === "price-desc" ? { price: "desc" }
    : sort === "newest" ? { createdAt: "desc" }
    : sort === "rating" ? { rating: "desc" }
    : { createdAt: "desc" };

  // Sizes and colours are stored as JSON strings, so filter them after serialising.
  const filterInMemory = Boolean(size || color);
  const rows = await db.product.findMany({
    where,
    orderBy,
    take: limit > 0 && !filterInMemory ? limit : undefined,
    include: { category: true, collections: { include: { collection: true } }, reviews: true },
  });

  let products = rows.map(serializeProduct);
  if (size) products = products.filter((p) => p.sizes.includes(size));
  if (color) products = products.filter((p) => p.colors.some((c) => c.name.toLowerCase() === color));
  if (filterInMemory && limit > 0) products = products.slice(0, limit);

  return NextResponse.json({ products, count: products.length });
}
