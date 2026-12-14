import { randomBytes } from "node:crypto";
import { db } from "@/server/db";
import { log } from "@/server/log";
import { initializeTransaction, verifyTransaction } from "@/server/paystack";
import { siteUrl } from "@/server/site-url";

export type Settlement = "paid" | "pending" | "failed" | "mismatch" | "unknown";

/**
 * Asks Paystack what really happened and records it. The webhook, the return
 * page and the "Check payment" button all use this. Safe to run many times.
 */
export async function settlePayment(reference: string): Promise<Settlement> {
  const payment = await db.payment.findUnique({ where: { reference } });
  if (!payment) return "unknown";
  if (payment.status === "SUCCESS") return "paid";

  const result = await verifyTransaction(reference);
  const details = { channel: result.channel ?? null, gatewayResponse: result.gateway_response ?? null };

  if (result.status !== "success") {
    if (result.status === "failed" || result.status === "reversed") {
      await db.payment.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: { status: "FAILED", ...details },
      });
      return "failed";
    }
    return "pending";
  }

  // requested_amount is what we asked for; amount can also include fees paid by the customer.
  const paidKobo = result.requested_amount ?? result.amount;
  if (result.reference !== reference || result.currency !== "NGN" || paidKobo !== payment.amountKobo) {
    await db.payment.update({ where: { id: payment.id }, data: { status: "MISMATCH", ...details } });
    log("error", "payment_mismatch", { reference, expected: payment.amountKobo, paidKobo });
    return "mismatch";
  }

  const paidAt = result.paid_at ? new Date(result.paid_at) : new Date();
  // Both updates succeed together, and each only changes a row that is not already done.
  await db.$transaction([
    db.payment.updateMany({
      where: { id: payment.id, status: { not: "SUCCESS" } },
      data: { status: "SUCCESS", paidAt, ...details },
    }),
    db.order.updateMany({
      where: { id: payment.orderId, paymentStatus: "UNPAID" },
      data: { paymentStatus: "PAID", paidAt },
    }),
  ]);
  log("info", "payment_confirmed", { reference });
  return "paid";
}

/** Returns the Paystack page to send the customer to, or null if the order needs no payment. */
export async function startPayment(orderId: string): Promise<string | null> {
  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { payments: { where: { status: "PENDING" }, orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (order.paymentMethod !== "PAYSTACK" || order.paymentStatus === "PAID" || order.status === "CANCELLED") {
    return null;
  }

  // Before making a new attempt, make sure the last one did not already work.
  const last = order.payments[0];
  if (last?.authorizationUrl) {
    const settlement = await settlePayment(last.reference).catch(() => "pending" as const);
    if (settlement === "paid") return null;
    // Old payment pages can expire, so only reuse a recent one. If the old one is
    // still paid later, the webhook records it and admin sees any double payment.
    if (settlement === "pending" && Date.now() - last.createdAt.getTime() < 30 * 60_000) {
      return last.authorizationUrl;
    }
  }

  const reference = `${order.orderNumber}-${randomBytes(4).toString("hex")}`;
  const payment = await db.payment.create({
    data: { orderId: order.id, reference, amountKobo: order.totalKobo },
  });

  try {
    const { authorization_url } = await initializeTransaction({
      email: order.customerEmail,
      amountKobo: order.totalKobo,
      reference,
      callbackUrl: `${siteUrl()}/payment/callback`,
      orderNumber: order.orderNumber,
    });
    await db.payment.update({ where: { id: payment.id }, data: { authorizationUrl: authorization_url } });
    return authorization_url;
  } catch (error) {
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    throw error;
  }
}
