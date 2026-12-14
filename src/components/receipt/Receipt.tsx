import { formatDateTime } from "@/lib/hours";
import { formatNaira } from "@/lib/money";
import { PAYMENT_METHOD_LABELS, type ReceiptData } from "@/server/receipt";

export function Receipt({ data, className = "" }: { data: ReceiptData; className?: string }) {
  const { order, restaurant } = data;
  const paid = order.paymentStatus === "PAID";

  return (
    <article className={`receipt mx-auto max-w-2xl rounded-lg border border-line bg-white p-6 text-base ${className}`}>
      <header className="text-center">
        {restaurant.logoImageId && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/images/${restaurant.logoImageId}`} alt="" className="mx-auto mb-2 h-16 object-contain" />
        )}
        <h2 className="text-2xl">{restaurant.name}</h2>
        <p className="receipt-muted text-smoke">{restaurant.address}<br />{restaurant.phone}<br />{restaurant.email}</p>
      </header>

      <div className="my-4 border-y border-dashed border-ink/40 py-3">
        <p className="font-bold">{paid ? "Receipt" : "Order slip (not paid)"}</p>
        <p>Order number: <strong>{order.orderNumber}</strong></p>
        <p>Date: {formatDateTime(order.createdAt)}</p>
      </div>

      <p>
        {order.customerName}<br />
        {order.customerPhone}<br />
        <span className="break-all">{order.customerEmail}</span>
      </p>
      <p className="mt-1">{order.fulfilment === "DELIVERY" ? `Delivery to: ${order.deliveryAddress}` : "Pickup"}</p>
      {order.notes && <p className="mt-1">Notes: {order.notes}</p>}

      <table className="mt-4 w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-ink/40">
            <th className="py-1 font-semibold">Item</th>
            <th className="py-1 pl-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.id} className="break-inside-avoid border-b border-line align-top">
              <td className="py-1">
                {item.name}
                {item.options.length > 0 && <div className="receipt-muted text-smoke">{item.options.join(", ")}</div>}
                {item.instructions && <div className="receipt-muted text-smoke">{item.instructions}</div>}
                <div>{item.quantity} × {formatNaira(item.unitPriceKobo)}</div>
              </td>
              <td className="py-1 pl-2 text-right tabular-nums">{formatNaira(item.lineTotalKobo)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="mt-3 break-inside-avoid">
        {[
          ["Subtotal", formatNaira(order.subtotalKobo)],
          ["Delivery fee", formatNaira(order.deliveryFeeKobo)],
          ["Discount", `${order.discountKobo ? "-" : ""}${formatNaira(order.discountKobo)}`],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd className="tabular-nums">{value}</dd></div>
        ))}
        <div className="mt-1 flex justify-between gap-3 border-t border-ink/40 pt-1 text-xl font-bold">
          <dt>Total</dt><dd className="tabular-nums">{formatNaira(order.totalKobo)}</dd>
        </div>
      </dl>

      <p className="mt-3">
        Payment method: {PAYMENT_METHOD_LABELS[order.paymentMethod]}<br />
        Payment status: <strong>{paid ? "Paid" : "Not paid"}</strong>
        {data.reference && <><br /><span className="break-all">Reference: {data.reference}</span></>}
      </p>
      <p className="mt-4 text-center font-semibold">Thank you for your order.</p>
    </article>
  );
}
