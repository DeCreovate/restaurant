import { randomBytes } from "node:crypto";
import type { z } from "zod";
import type { checkoutSchema } from "@/lib/schemas";
import { quoteCart } from "@/server/cart";
import { db } from "@/server/db";
import { canTakeOrders, getSettings, onlinePaymentAvailable } from "@/server/settings";

/** A problem the customer can fix; its message is safe to show them. */
export class OrderError extends Error {}

// Letters and numbers that are hard to confuse with each other.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function newOrderNumber(): string {
  const day = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  const suffix = [...randomBytes(6)].map((byte) => ALPHABET[byte % ALPHABET.length]).join("");
  return `ORD-${day}-${suffix}`;
}

export async function createOrder(input: z.output<typeof checkoutSchema>) {
  const existing = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (existing) return existing;

  const settings = await getSettings();
  const open = canTakeOrders(settings);
  if (!open.ok) throw new OrderError(open.reason);
  if (input.fulfilment === "DELIVERY" && !settings.deliveryEnabled) throw new OrderError("Delivery is not available right now.");
  if (input.fulfilment === "PICKUP" && !settings.pickupEnabled) throw new OrderError("Pickup is not available right now.");
  if (input.paymentMethod === "CASH" && !settings.cashEnabled) throw new OrderError("Cash payment is not available.");
  if (input.paymentMethod === "PAYSTACK" && !onlinePaymentAvailable()) throw new OrderError("Online payment is not set up yet.");

  const recentUnpaid = await db.order.count({
    where: {
      customerPhone: input.phone,
      paymentStatus: "UNPAID",
      createdAt: { gt: new Date(Date.now() - 10 * 60_000) },
    },
  });
  if (recentUnpaid >= 5) throw new OrderError("Too many orders in a short time. Please wait a few minutes or call us.");

  const quote = await quoteCart(input);
  const broken = quote.lines.find((line) => line.error);
  if (broken) throw new OrderError(broken.error!);
  if (quote.promoError) throw new OrderError(quote.promoError);
  if (quote.totalKobo !== input.expectedTotalKobo) {
    throw new OrderError("Prices have changed. Check the new total and place your order again.");
  }
  if (input.paymentMethod === "PAYSTACK" && quote.totalKobo < 10_000) {
    throw new OrderError("Online payment needs an order of at least ₦100.");
  }

  const customer = await db.customer.upsert({
    where: { email_phone: { email: input.email, phone: input.phone } },
    create: { email: input.email, phone: input.phone, name: input.name },
    update: { name: input.name },
  });

  try {
    return await db.order.create({
      data: {
        orderNumber: newOrderNumber(),
        accessToken: randomBytes(24).toString("base64url"),
        idempotencyKey: input.idempotencyKey,
        customerId: customer.id,
        customerName: input.name,
        customerPhone: input.phone,
        customerEmail: input.email,
        fulfilment: input.fulfilment,
        deliveryAddress: input.fulfilment === "DELIVERY" ? input.address : null,
        notes: input.notes,
        paymentMethod: input.paymentMethod,
        subtotalKobo: quote.subtotalKobo,
        deliveryFeeKobo: quote.deliveryFeeKobo,
        discountKobo: quote.discountKobo,
        totalKobo: quote.totalKobo,
        promoCode: quote.promoCode,
        items: {
          create: quote.lines.map((line) => ({
            menuItemId: line.itemId,
            name: line.name,
            options: line.options,
            instructions: line.instructions,
            unitPriceKobo: line.unitPriceKobo,
            quantity: line.quantity,
            lineTotalKobo: line.lineTotalKobo,
          })),
        },
      },
    });
  } catch (error) {
    // Two clicks arriving together: the unique key lets only one order through.
    const winner = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
    if (winner) return winner;
    throw error;
  }
}

export function findOrderByToken(accessToken: string) {
  return db.order.findUnique({
    where: { accessToken },
    include: { items: true, payments: { orderBy: { createdAt: "desc" } } },
  });
}
