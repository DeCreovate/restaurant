/**
 * All money in this app is stored as a whole number of kobo (₦1 = 100 kobo).
 * Whole numbers avoid rounding errors, and Paystack expects amounts in kobo.
 */
const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  currencyDisplay: "narrowSymbol",
});

/** Turns 250000 into "₦2,500.00". */
export function formatNaira(kobo: number): string {
  if (!Number.isSafeInteger(kobo)) {
    throw new RangeError(`Amount must be a whole number of kobo, got ${kobo}`);
  }
  return nairaFormatter.format(kobo / 100);
}

/** Turns what an admin types ("2,500" or "2500.50") into kobo. Returns null if invalid. */
export function parseNaira(input: string): number | null {
  const cleaned = input.replace(/[₦,\s]/g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}
