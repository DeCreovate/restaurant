"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { MealDialog } from "@/components/menu/MealDialog";
import { MealImage } from "@/components/ui/MealImage";
import { formatNaira } from "@/lib/money";

export type MenuMeal = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceKobo: number;
  imageId: string | null;
  isAvailable: boolean;
  optionGroups: {
    id: string;
    name: string;
    minSelect: number;
    maxSelect: number;
    options: { id: string; name: string; priceKobo: number }[];
  }[];
};

export function MenuBrowser({ categories, meals }: { categories: { id: string; name: string }[]; meals: MenuMeal[] }) {
  const { add, count } = useCart();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [open, setOpen] = useState<MenuMeal | null>(null);
  const [message, setMessage] = useState("");

  const needle = query.trim().toLowerCase();
  const visible = meals.filter(
    (meal) =>
      (category === "all" || meal.categoryId === category) &&
      `${meal.name} ${meal.description}`.toLowerCase().includes(needle),
  );

  function addMeal(meal: MenuMeal, choice: { optionIds: string[]; quantity: number; instructions: string }) {
    add({ itemId: meal.id, ...choice });
    setMessage(`${meal.name} added to your cart.`);
    setOpen(null);
  }

  return (
    <>
      <label className="relative block max-w-md">
        <span className="sr-only">Search the menu</span>
        <Search aria-hidden className="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-smoke" />
        <input type="search" placeholder="Search the menu" className="field mt-0 pl-10" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Categories">
        {[{ id: "all", name: "All" }, ...categories].map((item) => (
          <button key={item.id} type="button" aria-pressed={category === item.id} onClick={() => setCategory(item.id)} className="btn btn-outline rounded-full aria-pressed:border-leaf aria-pressed:bg-leaf aria-pressed:text-white">
            {item.name}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="mt-10 text-smoke">{meals.length ? "No meals match. Try another word or category." : "Our menu is being prepared. Please check back soon."}</p>
      ) : (
        <ul className="mt-8 grid gap-x-10 md:grid-cols-2">
          {visible.map((meal) => (
            <li key={meal.id} className="flex gap-4 border-b border-line py-5">
              <MealImage imageId={meal.imageId} name={meal.name} className="size-28 shrink-0 rounded-md sm:size-36" />
              <div className="flex min-w-0 flex-1 flex-col">
                <h2 className="text-xl">{meal.name}</h2>
                <p className="text-base text-smoke">{meal.description}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                  <p className="font-semibold tabular-nums">{formatNaira(meal.priceKobo)}</p>
                  {meal.isAvailable ? (
                    <button type="button" className="btn btn-primary" aria-label={`Add ${meal.name} to cart`} onClick={() => (meal.optionGroups.length ? setOpen(meal) : addMeal(meal, { optionIds: [], quantity: 1, instructions: "" }))}>
                      Add to cart
                    </button>
                  ) : (
                    <p className="text-base text-pepper">Not available today</p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {open && <MealDialog meal={open} onClose={() => setOpen(null)} onAdd={(choice) => addMeal(open, choice)} />}
      <p role="status" className="sr-only">{message}</p>
      {count > 0 && (
        <div className="sticky bottom-4 mt-8 flex justify-center">
          <Link href="/cart" className="btn btn-dark shadow-lg">View cart ({count})</Link>
        </div>
      )}
    </>
  );
}
