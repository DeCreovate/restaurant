"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { MenuMeal } from "@/components/menu/MenuBrowser";
import { formatNaira } from "@/lib/money";

type Props = {
  meal: MenuMeal;
  onClose: () => void;
  onAdd: (choice: { optionIds: string[]; quantity: number; instructions: string }) => void;
};

/** Size, extras and instructions for one meal. */
export function MealDialog({ meal, onClose, onAdd }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<string[]>(() =>
    // Pre-select the first choice of each required single-choice group.
    meal.optionGroups.flatMap((group) => (group.minSelect === 1 && group.maxSelect === 1 ? [group.options[0]?.id] : [])),
  );
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  const options = meal.optionGroups.flatMap((group) => group.options);
  const unitKobo = meal.priceKobo + options.filter((o) => selected.includes(o.id)).reduce((sum, o) => sum + o.priceKobo, 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing = meal.optionGroups.find((group) => {
      const count = group.options.filter((o) => selected.includes(o.id)).length;
      return count < group.minSelect || count > group.maxSelect;
    });
    if (missing) {
      setError(`Choose ${missing.minSelect} to ${missing.maxSelect} for ${missing.name}.`);
      return;
    }
    const instructions = String(new FormData(event.currentTarget).get("instructions") ?? "").trim();
    onAdd({ optionIds: selected, quantity, instructions });
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="meal-title" className="m-auto w-[min(32rem,94vw)] rounded-lg p-0 backdrop:bg-black/60">
      <form onSubmit={submit} className="space-y-5 p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 id="meal-title">{meal.name}</h2>
          <button type="button" aria-label="Close" className="btn btn-outline px-3" onClick={onClose}>
            <X aria-hidden className="size-5" />
          </button>
        </div>
        {meal.optionGroups.map((group) => {
          const single = group.maxSelect === 1 && group.minSelect === 1;
          const ids = group.options.map((o) => o.id);
          const count = selected.filter((id) => ids.includes(id)).length;
          return (
            <fieldset key={group.id}>
              <legend className="label">
                {group.name}{" "}
                <span className="font-normal text-smoke">{single ? "(choose one)" : `(up to ${group.maxSelect}${group.minSelect ? `, at least ${group.minSelect}` : ""})`}</span>
              </legend>
              {group.options.map((option) => {
                const checked = selected.includes(option.id);
                return (
                  <label key={option.id} className="flex min-h-10 items-center gap-3">
                    <input
                      type={single ? "radio" : "checkbox"}
                      name={group.id}
                      checked={checked}
                      disabled={!single && !checked && count >= group.maxSelect}
                      onChange={() => {
                        setError("");
                        setSelected((current) =>
                          single
                            ? [...current.filter((id) => !ids.includes(id)), option.id]
                            : checked
                              ? current.filter((id) => id !== option.id)
                              : [...current, option.id],
                        );
                      }}
                    />
                    <span className="flex-1">{option.name}</span>
                    {option.priceKobo > 0 && <span className="text-smoke">+{formatNaira(option.priceKobo)}</span>}
                  </label>
                );
              })}
            </fieldset>
          );
        })}
        <label className="label">
          Special instructions
          <textarea name="instructions" className="field" rows={2} maxLength={200} />
        </label>
        <label className="label">
          Quantity
          <input type="number" min={1} max={50} required className="field w-28" value={quantity || ""} onChange={(e) => setQuantity(Number(e.target.value))} />
        </label>
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="btn btn-primary w-full">Add {formatNaira(unitKobo * Math.max(1, quantity))}</button>
      </form>
    </dialog>
  );
}
