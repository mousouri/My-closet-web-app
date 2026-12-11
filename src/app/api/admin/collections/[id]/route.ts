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
    const collection = await db.collection.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: String(body.name).trim() }),
        ...(body.slug !== undefined && { slug: slugify(String(body.slug)) }),
        ...(body.season !== undefined && { season: String(body.season).trim() || null }),
        ...(body.description !== undefined && { description: String(body.description).trim() || null }),
        ...(body.image !== undefined && { image: String(body.image).trim() || null }),
      },
    });
    return NextResponse.json({ collection });
  } catch {
    return NextResponse.json({ error: "Could not save — the slug may already be in use" }, { status: 409 });
  }
}

// Deleting a collection only unlinks its products; the products themselves stay.
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  await db.collection.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
