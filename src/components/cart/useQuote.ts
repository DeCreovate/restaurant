"use client";

import { useEffect, useState } from "react";
import { getQuote } from "@/app/(site)/actions";
import { useCart } from "@/components/cart/CartProvider";
import type { Quote } from "@/server/cart";

/** Fetches current prices from the server whenever the cart changes. */
export function useQuote() {
  const { cart, ready } = useCart();
  const [result, setResult] = useState<{ request: string; quote: Quote | null }>({ request: "", quote: null });
  const [attempt, setAttempt] = useState(0);
  const { lines, promoCode, fulfilment } = cart;
  const request = JSON.stringify({ lines, promoCode, fulfilment });

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const quote = await getQuote(JSON.parse(request)).catch(() => null);
      if (!cancelled) setResult({ request, quote });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ready, request, attempt]);

  const loading = result.request !== request;
  return {
    quote: result.quote,
    loading,
    failed: !loading && !result.quote,
    refresh: () => setAttempt((value) => value + 1),
  };
}
