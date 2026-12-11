import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { slugify } from "@/lib/slug";

// POST /api/admin/categories — { name, slug?, description?, image? }
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  try {
    const category = await db.category.create({
      data: {
        name,
        slug: slugify(body.slug || name),
        description: body.description?.trim() || null,
        image: body.image?.trim() || null,
      },
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "A category with this name or slug already exists" }, { status: 409 });
  }
}
