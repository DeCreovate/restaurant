import { priceLine, promoDiscount } from "@/lib/pricing";
import type { CartInput } from "@/lib/schemas";
import { db } from "@/server/db";
import { getSettings } from "@/server/settings";

/** Prices a cart using only what is in the database. */
export async function quoteCart(input: CartInput) {
  const settings = await getSettings();
  const items = await db.menuItem.findMany({
    where: { id: { in: input.lines.map((line) => line.itemId) } },
    include: { optionGroups: { include: { options: true }, orderBy: { sortOrder: "asc" } } },
  });

  const lines = input.lines.map((line) => {
    const item = items.find((candidate) => candidate.id === line.itemId);
    const priced = item
      ? priceLine(item, line.optionIds)
      : ({ ok: false, error: "This meal is no longer on the menu." } as const);
    return {
      key: line.key,
      itemId: line.itemId,
      name: item?.name ?? "Removed meal",
      imageId: item?.imageId ?? null,
      quantity: line.quantity,
      instructions: line.instructions,
      options: priced.ok ? priced.options : [],
      unitPriceKobo: priced.ok ? priced.unitPriceKobo : 0,
      lineTotalKobo: priced.ok ? priced.unitPriceKobo * line.quantity : 0,
      error: priced.ok ? null : priced.error,
    };
  });

  const subtotalKobo = lines.reduce((sum, line) => sum + line.lineTotalKobo, 0);
  let discountKobo = 0;
  let promoCode: string | null = null;
  let promoError: string | null = null;

  if (input.promoCode) {
    const promo = await db.promotion.findUnique({ where: { code: input.promoCode.toUpperCase() } });
    const result = promoDiscount(promo, subtotalKobo);
    discountKobo = result.discountKobo;
    promoError = result.error ?? null;
    if (!result.error) promoCode = promo!.code;
  }

  const deliveryFeeKobo = input.fulfilment === "DELIVERY" && lines.length > 0 ? settings.deliveryFeeKobo : 0;

  return {
    lines,
    subtotalKobo,
    discountKobo,
    deliveryFeeKobo,
    totalKobo: subtotalKobo - discountKobo + deliveryFeeKobo,
    promoCode,
    promoError,
  };
}

export type Quote = Awaited<ReturnType<typeof quoteCart>>;
