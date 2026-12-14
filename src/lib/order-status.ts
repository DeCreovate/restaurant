export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY_FOR_PICKUP",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "CANCELLED",
] as const;

export type Status = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY_FOR_PICKUP: "Ready for pickup",
  OUT_FOR_DELIVERY: "Out for delivery",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

type OrderState = {
  status: Status;
  fulfilment: "DELIVERY" | "PICKUP";
  paymentMethod: "PAYSTACK" | "CASH";
  paymentStatus: "UNPAID" | "PAID";
};

/** Which statuses staff may move an order to next. */
export function nextStatuses(order: OrderState): Status[] {
  if (order.status === "COMPLETED" || order.status === "CANCELLED") return [];
  // Never cook an online order before the money is confirmed.
  if (order.paymentMethod === "PAYSTACK" && order.paymentStatus !== "PAID") return ["CANCELLED"];

  const forward: Record<string, Status> = {
    PENDING: "CONFIRMED",
    CONFIRMED: "PREPARING",
    PREPARING: order.fulfilment === "PICKUP" ? "READY_FOR_PICKUP" : "OUT_FOR_DELIVERY",
    READY_FOR_PICKUP: "COMPLETED",
    OUT_FOR_DELIVERY: "COMPLETED",
  };
  return [forward[order.status], "CANCELLED"];
}
