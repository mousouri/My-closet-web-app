// Starter data for a fresh database: categories and collections only (no products,
// orders, accounts or reviews). Safe to run more than once — it updates by slug.
// Run with: npm run db:seed
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const CATEGORIES = [
  { name: "Slip Dresses", slug: "slip-dresses", description: "Liquid silk and satin slips that move with you.", image: "/images/brand/blue-slip-dress.jpg" },
  { name: "Midi & Maxi", slug: "midi-maxi", description: "Floor-skimming silhouettes for day to evening.", image: "/images/brand/plum-midi-dress.jpg" },
  { name: "Evening", slug: "evening", description: "Considered gowns for the occasions that matter.", image: "/images/brand/red-gown-twirl.jpg" },
  { name: "The Basics", slug: "basics", description: "The quietly perfect foundation pieces.", image: "/images/brand/white-shirt-dress.jpg" },
  { name: "Skirts & Trousers", slug: "bottoms", description: "Soft tailoring and fluid bottoms.", image: "/images/brand/pleated-skirt.jpg" },
  { name: "Accessories", slug: "accessories", description: "The finishing touch — bags, scarves, gold.", image: "/images/brand/rose-gold-bracelet.jpg" },
];

const COLLECTIONS = [
  { name: "The Essentials", slug: "the-essentials", season: "All Season", description: "Twelve pieces. One quietly perfect wardrobe. Designed to layer, mix, and travel.", image: "/images/brand/atelier-knitwear-rail.jpg" },
  { name: "Evening Edit", slug: "evening-edit", season: "AW25", description: "Slips, silk, and candlelight. For dinners that run late.", image: "/images/brand/plum-evening-dress.jpg" },
  { name: "Resort", slug: "resort", season: "SS25", description: "Lighter weights, softer palettes. Made for slow afternoons.", image: "/images/brand/polka-dot-resort.jpg" },
];

async function main() {
  for (const c of CATEGORIES) {
    await db.category.upsert({ where: { slug: c.slug }, create: c, update: c });
  }
  for (const c of COLLECTIONS) {
    await db.collection.upsert({ where: { slug: c.slug }, create: c, update: c });
  }
  console.log(`Seeded ${CATEGORIES.length} categories and ${COLLECTIONS.length} collections.`);
}

main()
  .catch((e) => {
    console.error(e);
    throw e;
  })
  .finally(() => db.$disconnect());
