import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { slugify } from "@/lib/slug";

// POST /api/admin/collections — { name, slug?, season?, description?, image? }
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  try {
    const collection = await db.collection.create({
      data: {
        name,
        slug: slugify(body.slug || name),
        season: body.season?.trim() || null,
        description: body.description?.trim() || null,
        image: body.image?.trim() || null,
      },
    });
    return NextResponse.json({ collection }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "A collection with this slug already exists" }, { status: 409 });
  }
}
