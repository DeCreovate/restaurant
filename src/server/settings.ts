import { cache } from "react";
import { DEFAULT_HOURS, isOpenAt, type DayHours } from "@/lib/hours";
import { db } from "@/server/db";

/** The single settings row, created with placeholders on first use. */
export const getSettings = cache(async () => {
  let row = await db.settings.findUnique({ where: { id: 1 } });
  if (!row) {
    // skipDuplicates: two first visitors at once must not cause an error.
    await db.settings.createMany({ data: [{ id: 1 }], skipDuplicates: true });
    row = await db.settings.findUniqueOrThrow({ where: { id: 1 } });
  }
  const openingHours = (row.openingHours as DayHours[] | null) ?? DEFAULT_HOURS;
  return { ...row, openingHours };
});

export type RestaurantSettings = Awaited<ReturnType<typeof getSettings>>;

export function canTakeOrders(settings: RestaurantSettings): { ok: boolean; reason?: string } {
  if (!settings.acceptingOrders) return { ok: false, reason: "We are not taking online orders right now." };
  if (settings.enforceHours && !isOpenAt(settings.openingHours)) {
    return { ok: false, reason: "We are closed right now. Please order during opening hours." };
  }
  if (!settings.deliveryEnabled && !settings.pickupEnabled) {
    return { ok: false, reason: "Ordering is paused at the moment." };
  }
  return { ok: true };
}

/** Card payment is offered only when a Paystack key has been configured. */
export function onlinePaymentAvailable(): boolean {
  return Boolean(process.env.PAYSTACK_SECRET_KEY);
}
