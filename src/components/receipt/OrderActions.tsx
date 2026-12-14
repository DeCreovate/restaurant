"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { checkPayment, retryPayment } from "@/app/(site)/actions";
import { useCart } from "@/components/cart/CartProvider";

/** Empties the cart once the order it came from is confirmed. */
export function ClearCartForOrder({ token }: { token: string }) {
  const { clear, ready } = useCart();
  useEffect(() => {
    if (!ready) return;
    try {
      if (localStorage.getItem("pending-order") !== token) return;
      localStorage.removeItem("pending-order");
      sessionStorage.removeItem("checkout-key");
    } catch {
      return;
    }
    clear();
  }, [ready, token, clear]);
  return null;
}

export function PaymentActions({ token }: { token: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={() =>
            startTransition(async () => {
              const result = await retryPayment(token);
              if ("error" in result) setMessage(result.error);
              else if (result.url) window.location.assign(result.url);
              else router.refresh();
            })
          }
        >
          Pay now
        </button>
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => startTransition(async () => setMessage((await checkPayment(token)).message))}>
          Check payment status
        </button>
      </div>
      <p role="status" className="text-base">{message}</p>
    </div>
  );
}
