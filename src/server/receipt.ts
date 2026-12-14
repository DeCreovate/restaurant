import { findOrderByToken } from "@/server/orders";
import { getSettings } from "@/server/settings";

export const PAYMENT_METHOD_LABELS = { PAYSTACK: "Paystack (online)", CASH: "Cash" } as const;

/** Everything a receipt shows, used by the web page and the PDF. */
export async function getReceiptData(token: string) {
  const order = await findOrderByToken(token);
  if (!order) return null;
  const restaurant = await getSettings();
  const reference = order.payments.find((payment) => payment.status === "SUCCESS")?.reference ?? null;
  return { order, restaurant, reference };
}

export type ReceiptData = NonNullable<Awaited<ReturnType<typeof getReceiptData>>>;
