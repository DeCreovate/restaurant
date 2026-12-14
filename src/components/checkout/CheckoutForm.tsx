"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { placeOrder } from "@/app/(site)/actions";
import { useCart } from "@/components/cart/CartProvider";
import { OrderTotals } from "@/components/cart/OrderTotals";
import { useQuote } from "@/components/cart/useQuote";
import { formatNaira } from "@/lib/money";

type Props = {
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  cashEnabled: boolean;
  onlineEnabled: boolean;
  closedReason?: string;
};

// The same submission keeps the same key, so a double click cannot make two orders.
function keyFor(signature: string): string {
  try {
    const saved = JSON.parse(sessionStorage.getItem("checkout-key") ?? "null");
    if (saved?.signature === signature) return saved.key;
    const key = crypto.randomUUID();
    sessionStorage.setItem("checkout-key", JSON.stringify({ signature, key }));
    return key;
  } catch {
    return crypto.randomUUID();
  }
}

export function CheckoutForm(props: Props) {
  const router = useRouter();
  const { cart, ready, update } = useCart();
  const { quote, loading, failed, refresh } = useQuote();
  const [method, setMethod] = useState<"PAYSTACK" | "CASH">(props.onlineEnabled ? "PAYSTACK" : "CASH");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (props.closedReason) return <p className="notice">{props.closedReason}</p>;
  if (!ready) return <p className="text-smoke">Loading your cart…</p>;
  if (cart.lines.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-smoke">Your cart is empty.</p>
        <Link href="/menu" className="btn btn-primary">View the menu</Link>
      </div>
    );
  }
  if (!props.onlineEnabled && !props.cashEnabled) {
    return <p className="notice">No payment method is available yet. Please call us to order.</p>;
  }

  const fulfilmentAllowed = cart.fulfilment === "DELIVERY" ? props.deliveryEnabled : props.pickupEnabled;
  const delivery = cart.fulfilment === "DELIVERY";
  const broken = quote?.lines.some((line) => line.error) || quote?.promoError;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quote) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    const details = {
      lines: cart.lines,
      promoCode: cart.promoCode,
      fulfilment: cart.fulfilment,
      name: text("name"),
      phone: text("phone"),
      email: text("email"),
      address: text("address"),
      notes: cart.notes,
      paymentMethod: method,
      expectedTotalKobo: quote.totalKobo,
    };
    setBusy(true);
    setError("");
    const result = await placeOrder({ ...details, idempotencyKey: keyFor(JSON.stringify(details)) }).catch(() => ({
      error: "We could not reach the server. Check your connection and try again.",
    }));

    if ("error" in result) {
      setError(result.error);
      setBusy(false);
      refresh();
      return;
    }
    try {
      // The order page empties the cart once this order is paid (or is cash).
      localStorage.setItem("pending-order", result.token);
    } catch {}
    if (result.paymentUrl) window.location.assign(result.paymentUrl);
    else router.push(`/order/${result.token}`);
  }

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-5">
        <label className="label">Full name<input name="name" required minLength={2} maxLength={80} autoComplete="name" className="field" /></label>
        <label className="label">Phone number<input name="phone" type="tel" required autoComplete="tel" className="field" /></label>
        <label className="label">Email address<input name="email" type="email" required autoComplete="email" className="field" /></label>

        <fieldset>
          <legend className="label">Delivery or pickup</legend>
          <div className="mt-2 flex gap-6">
            <label className="flex items-center gap-2">
              <input type="radio" checked={delivery} disabled={!props.deliveryEnabled} onChange={() => update({ fulfilment: "DELIVERY" })} /> Delivery
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={!delivery} disabled={!props.pickupEnabled} onChange={() => update({ fulfilment: "PICKUP" })} /> Pickup
            </label>
          </div>
          {!fulfilmentAllowed && <p className="alert mt-2">That option is not available. Choose the other one.</p>}
        </fieldset>
        {delivery && (
          <label className="label">Delivery address<textarea name="address" required minLength={8} maxLength={300} rows={3} autoComplete="street-address" className="field" /></label>
        )}
        <label className="label">
          Order notes
          <textarea className="field" rows={3} maxLength={500} value={cart.notes} onChange={(e) => update({ notes: e.target.value })} />
        </label>

        <fieldset>
          <legend className="label">Payment method</legend>
          {props.onlineEnabled && (
            <label className="mt-2 flex items-center gap-2">
              <input type="radio" checked={method === "PAYSTACK"} onChange={() => setMethod("PAYSTACK")} /> Pay online with Paystack (card, transfer and more)
            </label>
          )}
          {props.cashEnabled && (
            <label className="mt-2 flex items-center gap-2">
              <input type="radio" checked={method === "CASH"} onChange={() => setMethod("CASH")} /> {delivery ? "Cash on delivery" : "Pay on pickup"}
            </label>
          )}
        </fieldset>
      </div>

      <aside className="panel h-fit space-y-4">
        <h2 className="text-2xl">Your order</h2>
        {quote && (
          <>
            <ul className="space-y-2 text-base">
              {quote.lines.map((line) => (
                <li key={line.key} className="flex justify-between gap-3">
                  <span>{line.quantity} × {line.name}{line.options.length > 0 && <span className="block text-smoke">{line.options.join(", ")}</span>}</span>
                  <span className="tabular-nums">{formatNaira(line.lineTotalKobo)}</span>
                </li>
              ))}
            </ul>
            <OrderTotals totals={quote} />
          </>
        )}
        {broken && <p className="alert">Some items or your promo code need attention. <Link href="/cart" className="underline">Go to your cart</Link>.</p>}
        {failed && <p className="alert">We could not load prices. <button type="button" className="underline" onClick={refresh}>Try again</button></p>}
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy || loading || !quote || Boolean(broken) || !fulfilmentAllowed}>
          {busy ? "Placing your order…" : method === "PAYSTACK" ? "Pay now" : "Place order"}
        </button>
      </aside>
    </form>
  );
}
