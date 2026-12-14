"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { cartSchema, type CartLine } from "@/lib/schemas";

export type Cart = { lines: CartLine[]; promoCode: string; fulfilment: "DELIVERY" | "PICKUP"; notes: string };

const STORAGE_KEY = "cart-v1";
const EMPTY: Cart = { lines: [], promoCode: "", fulfilment: "DELIVERY", notes: "" };

// The cart lives in localStorage so it survives a page refresh.
let cache: Cart | null = null;
const listeners = new Set<() => void>();

function read(): Cart {
  if (cache) return cache;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    const parsed = cartSchema.safeParse(saved);
    cache = parsed.success ? { ...parsed.data, notes: String(saved.notes ?? "") } : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: Cart) {
  cache = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked; the cart still works until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

type CartContextValue = {
  cart: Cart;
  /** False during the first server render, before the saved cart is known. */
  ready: boolean;
  count: number;
  add: (line: Omit<CartLine, "key">) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  update: (changes: Partial<Cart>) => void;
  setInstructions: (key: string, instructions: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const noop = () => () => {};

export function CartProvider({ children }: { children: ReactNode }) {
  const cart = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(noop, () => true, () => false);

  const add = useCallback((line: Omit<CartLine, "key">) => {
    const current = read();
    const key = [line.itemId, [...line.optionIds].sort().join(","), line.instructions].join("|");
    const exists = current.lines.some((item) => item.key === key);
    write({
      ...current,
      lines: exists
        ? current.lines.map((item) =>
            item.key === key ? { ...item, quantity: Math.min(50, item.quantity + line.quantity) } : item,
          )
        : [...current.lines, { ...line, key }],
    });
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const change = (key: string, changes: Partial<CartLine>) =>
      write({ ...read(), lines: read().lines.map((line) => (line.key === key ? { ...line, ...changes } : line)) });
    return {
      cart,
      ready,
      count: cart.lines.reduce((sum, line) => sum + line.quantity, 0),
      add,
      setQuantity: (key, quantity) => change(key, { quantity: Math.max(1, Math.min(50, quantity)) }),
      setInstructions: (key, instructions) => change(key, { instructions }),
      remove: (key) => write({ ...read(), lines: read().lines.filter((line) => line.key !== key) }),
      update: (changes) => write({ ...read(), ...changes }),
      clear: () => write(EMPTY),
    };
  }, [cart, ready, add]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
