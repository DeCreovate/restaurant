"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { OrderTotals } from "@/components/cart/OrderTotals";
import { useQuote } from "@/components/cart/useQuote";
import { MealImage } from "@/components/ui/MealImage";
import { formatNaira } from "@/lib/money";

export function CartView() {
  const { cart, ready, setQuantity, setInstructions, remove, update } = useCart();
  const { quote, loading, failed, refresh } = useQuote();
  const [code, setCode] = useState<string | null>(null);

  if (!ready) return <p className="text-smoke">Loading your cart…</p>;
  if (cart.lines.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-smoke">Your cart is empty.</p>
        <Link href="/menu" className="btn btn-primary">View the menu</Link>
      </div>
    );
  }
  if (failed) {
    return (
      <div className="space-y-4">
        <p className="alert" role="alert">We could not load your prices. Check your connection and try again.</p>
        <button type="button" className="btn btn-outline" onClick={refresh}>Try again</button>
      </div>
    );
  }

  const blocked = loading || !quote || quote.lines.some((line) => line.error);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <ul className="divide-y divide-line">
        {cart.lines.map((line) => {
          const priced = quote?.lines.find((item) => item.key === line.key);
          const name = priced?.name ?? "Loading…";
          return (
            <li key={line.key} className="flex gap-4 py-5 first:pt-0">
              <MealImage imageId={priced?.imageId ?? null} name={name} className="size-20 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <h2 className="text-xl">{name}</h2>
                  <p className="font-semibold tabular-nums">{priced ? formatNaira(priced.lineTotalKobo) : ""}</p>
                </div>
                {priced?.options.length ? <p className="text-base text-smoke">{priced.options.join(", ")}</p> : null}
                {priced?.error && <p className="alert mt-2" role="alert">{priced.error}</p>}
                <label className="mt-2 block text-base text-smoke">
                  Instructions for this meal
                  <input
                    className="field"
                    maxLength={200}
                    defaultValue={line.instructions}
                    onBlur={(event) => setInstructions(line.key, event.target.value)}
                  />
                </label>
                <div className="mt-3 flex items-center gap-2">
                  <button type="button" className="btn btn-outline px-3" aria-label={`One less ${name}`} disabled={line.quantity <= 1} onClick={() => setQuantity(line.key, line.quantity - 1)}>
                    <Minus aria-hidden className="size-4" />
                  </button>
                  <span className="w-8 text-center tabular-nums" aria-label="Quantity">{line.quantity}</span>
                  <button type="button" className="btn btn-outline px-3" aria-label={`One more ${name}`} onClick={() => setQuantity(line.key, line.quantity + 1)}>
                    <Plus aria-hidden className="size-4" />
                  </button>
                  <button type="button" className="ml-auto flex items-center gap-1 text-base text-pepper underline" onClick={() => remove(line.key)}>
                    <Trash2 aria-hidden className="size-4" /> Remove
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <aside className="panel h-fit space-y-5">
        <fieldset>
          <legend className="label">How do you want it?</legend>
          <div className="mt-2 flex gap-4">
            {(["DELIVERY", "PICKUP"] as const).map((value) => (
              <label key={value} className="flex items-center gap-2">
                <input type="radio" name="fulfilment" checked={cart.fulfilment === value} onChange={() => update({ fulfilment: value })} />
                {value === "DELIVERY" ? "Delivery" : "Pickup"}
              </label>
            ))}
          </div>
        </fieldset>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            update({ promoCode: (code ?? cart.promoCode).trim().toUpperCase() });
          }}
        >
          <label className="label" htmlFor="promo">Promo code</label>
          <div className="flex items-end gap-2">
            <input id="promo" className="field" maxLength={30} value={code ?? cart.promoCode} onChange={(event) => setCode(event.target.value)} />
            <button className="btn btn-outline">Apply</button>
          </div>
          {quote?.promoError && <p className="mt-2 text-base text-pepper" role="alert">{quote.promoError}</p>}
          {quote?.promoCode && <p className="mt-2 text-base text-leaf">{quote.promoCode} applied.</p>}
        </form>
        <label className="label">
          Order instructions
          <textarea className="field" rows={3} maxLength={500} value={cart.notes} onChange={(event) => update({ notes: event.target.value })} />
        </label>
        {quote && <OrderTotals totals={quote} />}
        {blocked ? (
          <button className="btn btn-primary w-full" disabled>{loading ? "Updating prices…" : "Fix the items above"}</button>
        ) : (
          <Link href="/checkout" className="btn btn-primary w-full">Go to checkout</Link>
        )}
      </aside>
    </div>
  );
}
