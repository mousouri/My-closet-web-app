import { db } from "@/lib/db";
import { DEFAULT_SETTINGS, type StoreSettings } from "@/lib/settings-shared";

const ID = "store";

export async function getSettings(): Promise<StoreSettings> {
  const row = await db.storeSetting.findUnique({ where: { id: ID } });
  if (!row) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.data) as Partial<StoreSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
  const next = { ...(await getSettings()), ...patch };
  await db.storeSetting.upsert({
    where: { id: ID },
    create: { id: ID, data: JSON.stringify(next) },
    update: { data: JSON.stringify(next) },
  });
  return next;
}

export async function getAdminPasswordHash() {
  return (await db.storeSetting.findUnique({ where: { id: ID } }))?.adminPasswordHash ?? null;
}

export async function setAdminPasswordHash(hash: string) {
  await db.storeSetting.upsert({
    where: { id: ID },
    create: { id: ID, adminPasswordHash: hash },
    update: { adminPasswordHash: hash },
  });
}

/** Look up an active promo code (case-insensitive). */
export async function findPromo(code: string | null | undefined) {
  if (!code) return null;
  const wanted = code.trim().toUpperCase();
  const promo = (await getSettings()).promoCodes.find((p) => p.active && p.code.toUpperCase() === wanted);
  return promo ?? null;
}
