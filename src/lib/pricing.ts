/** Pure price calculations. Only the server's results are ever charged. */

export type PriceableItem = {
  name: string;
  priceKobo: number;
  isAvailable: boolean;
  optionGroups: {
    name: string;
    minSelect: number;
    maxSelect: number;
    options: { id: string; name: string; priceKobo: number }[];
  }[];
};

export type PricedLine =
  | { ok: true; unitPriceKobo: number; options: string[] }
  | { ok: false; error: string };

export function priceLine(item: PriceableItem, optionIds: string[]): PricedLine {
  if (!item.isAvailable) return { ok: false, error: `${item.name} is not available right now.` };

  const chosen = new Set(optionIds);
  let unitPriceKobo = item.priceKobo;
  const options: string[] = [];
  let matched = 0;

  for (const group of item.optionGroups) {
    const picked = group.options.filter((option) => chosen.has(option.id));
    if (picked.length < group.minSelect || picked.length > group.maxSelect) {
      return { ok: false, error: `Choose your ${group.name.toLowerCase()} for ${item.name} again.` };
    }
    for (const option of picked) {
      unitPriceKobo += option.priceKobo;
      options.push(`${group.name}: ${option.name}`);
      matched += 1;
    }
  }

  // An id that matched nothing means the menu changed since it was added.
  if (matched !== chosen.size) {
    return { ok: false, error: `${item.name} has changed. Remove it and add it again.` };
  }
  return { ok: true, unitPriceKobo, options };
}

export type Promo = {
  code: string;
  percentOff: number | null;
  amountOffKobo: number | null;
  minSubtotalKobo: number;
  endsAt: Date | null;
  isActive: boolean;
};

export function promoDiscount(
  promo: Promo | null,
  subtotalKobo: number,
  now = new Date(),
): { discountKobo: number; error?: string } {
  if (!promo || !promo.isActive || (promo.endsAt && promo.endsAt < now)) {
    return { discountKobo: 0, error: "That promo code is not valid." };
  }
  if (subtotalKobo < promo.minSubtotalKobo) {
    return { discountKobo: 0, error: "Your order is below the minimum for this code." };
  }
  const raw = promo.percentOff
    ? Math.floor((subtotalKobo * promo.percentOff) / 100)
    : (promo.amountOffKobo ?? 0);
  return { discountKobo: Math.min(raw, subtotalKobo) };
}
