/**
 * npm run db:seed          adds the menu categories only (safe for a real site)
 * npm run db:seed:sample   also adds SAMPLE meals for development. Delete them before launch.
 */
import "dotenv/config";

const CATEGORIES = ["Breakfast", "Lunch", "Dinner", "Drinks", "Desserts", "Specials"];

async function main() {
  const { db } = await import("../src/server/db");
  for (const [sortOrder, name] of CATEGORIES.entries()) {
    await db.category.upsert({ where: { name }, create: { name, sortOrder }, update: {} });
  }

  if (process.argv.includes("--sample")) {
    if (await db.menuItem.count()) {
      console.log("Meals already exist, so no sample meals were added.");
    } else {
      const note = "Sample dish with a made-up price.";
      const samples = [
        { category: "Breakfast", name: "Akara and pap", price: 1500 },
        { category: "Lunch", name: "Jollof rice and chicken", price: 3500, featured: true, options: true },
        { category: "Lunch", name: "Pounded yam and egusi", price: 4000, featured: true },
        { category: "Dinner", name: "Catfish pepper soup", price: 4500, featured: true },
        { category: "Drinks", name: "Zobo", price: 800 },
        { category: "Desserts", name: "Puff puff", price: 1000, featured: true },
      ];
      for (const sample of samples) {
        const category = await db.category.findUniqueOrThrow({ where: { name: sample.category } });
        await db.menuItem.create({
          data: {
            categoryId: category.id,
            name: sample.name,
            description: note,
            priceKobo: sample.price * 100,
            isFeatured: sample.featured ?? false,
            optionGroups: sample.options
              ? {
                  create: [
                    { name: "Size", minSelect: 1, maxSelect: 1, sortOrder: 0, options: { create: [{ name: "Regular", sortOrder: 0 }, { name: "Large", priceKobo: 100000, sortOrder: 1 }] } },
                    { name: "Extras", minSelect: 0, maxSelect: 2, sortOrder: 1, options: { create: [{ name: "Fried plantain", priceKobo: 50000 }, { name: "Extra chicken", priceKobo: 150000 }] } },
                  ],
                }
              : undefined,
          },
        });
      }
    }
  }
  console.log("Seed finished.");
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
