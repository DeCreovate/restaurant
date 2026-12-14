import { TIME_ZONE } from "@/lib/hours";
import { db } from "@/server/db";

// Online orders count only once paid; unfinished checkouts are not real orders.
export const REAL_ORDERS = { OR: [{ paymentMethod: "CASH" as const }, { paymentStatus: "PAID" as const }] };
const SALES = { paymentStatus: "PAID" as const, status: { not: "CANCELLED" as const } };

const dayKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);

export async function getStats() {
  const since = new Date(Date.now() - 13 * 86_400_000);
  since.setUTCHours(-1, 0, 0, 0); // midnight in Lagos (UTC+1)

  const [total, pending, completed, sales, recent] = await Promise.all([
    db.order.count({ where: REAL_ORDERS }),
    db.order.count({ where: { ...REAL_ORDERS, status: "PENDING" } }),
    db.order.count({ where: { status: "COMPLETED" } }),
    db.order.aggregate({ where: SALES, _sum: { totalKobo: true } }),
    db.order.findMany({ where: { ...SALES, paidAt: { gte: since } }, select: { paidAt: true, totalKobo: true } }),
  ]);

  const days = Array.from({ length: 14 }, (_, i) => {
    const key = dayKey(new Date(Date.now() - (13 - i) * 86_400_000));
    const revenue = recent.filter((o) => dayKey(o.paidAt!) === key).reduce((sum, o) => sum + o.totalKobo, 0);
    return { key, revenue };
  });

  return { total, pending, completed, salesKobo: sales._sum.totalKobo ?? 0, days };
}
