/** Small helpers for reading admin form fields safely. */
import { z } from "zod";
import { parseNaira } from "@/lib/money";

export class InputError extends Error {}

export function text(form: FormData, name: string, { min = 0, max = 200, label = name } = {}): string {
  const value = String(form.get(name) ?? "").trim();
  if (value.length < min) throw new InputError(`${label} is required.`);
  if (value.length > max) throw new InputError(`${label} is too long.`);
  return value;
}

export function money(value: string, label: string): number {
  const kobo = parseNaira(value);
  if (kobo === null) throw new InputError(`${label} must be an amount such as 2500 or 2500.50.`);
  return kobo;
}

export const checked = (form: FormData, name: string) => form.get(name) === "on";

const groupsSchema = z
  .array(
    z.object({
      name: z.string().trim().min(1).max(60),
      required: z.boolean(),
      maxSelect: z.number().int().min(1).max(20),
      options: z.array(z.object({ name: z.string().trim().min(1).max(60), price: z.string().max(20) })).min(1).max(30),
    }),
  )
  .max(10);

export function optionGroups(form: FormData) {
  let parsed;
  try {
    parsed = groupsSchema.parse(JSON.parse(String(form.get("groups") ?? "[]")));
  } catch {
    throw new InputError("Every group needs a name and at least one named choice.");
  }
  return parsed.map((group, sortOrder) => ({
    name: group.name,
    minSelect: group.required ? 1 : 0,
    maxSelect: group.maxSelect,
    sortOrder,
    options: {
      create: group.options.map((option, index) => ({
        name: option.name,
        priceKobo: money(option.price || "0", option.name),
        sortOrder: index,
      })),
    },
  }));
}
