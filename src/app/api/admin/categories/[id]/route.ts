import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { slugify } from "@/lib/slug";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  try {
    const category = await db.category.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: String(body.name).trim() }),
        ...(body.slug !== undefined && { slug: slugify(String(body.slug)) }),
        ...(body.description !== undefined && { description: String(body.description).trim() || null }),
        ...(body.image !== undefined && { image: String(body.image).trim() || null }),
      },
    });
    return NextResponse.json({ category });
  } catch {
    return NextResponse.json({ error: "Could not save — the name or slug may already be in use" }, { status: 409 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const count = await db.product.count({ where: { categoryId: id } });
  if (count > 0) {
    return NextResponse.json(
      { error: `Move or delete its ${count} product${count === 1 ? "" : "s"} first` },
      { status: 409 }
    );
  }
  await db.category.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
