"use client";

import { useState } from "react";

export type OptionGroupDraft = {
  name: string;
  required: boolean;
  maxSelect: number;
  options: { name: string; price: string }[];
};

/** Lets an admin describe sizes and extras. Saved as JSON in a hidden field. */
export function OptionsEditor({ initial }: { initial: OptionGroupDraft[] }) {
  const [groups, setGroups] = useState(initial);
  const edit = (index: number, changes: Partial<OptionGroupDraft>) =>
    setGroups(groups.map((group, i) => (i === index ? { ...group, ...changes } : group)));

  return (
    <fieldset className="space-y-4">
      <legend className="label">Sizes and extras</legend>
      <input type="hidden" name="groups" value={JSON.stringify(groups)} />
      {groups.map((group, index) => (
        <div key={index} className="panel space-y-3">
          <label className="label">Group name<input className="field" placeholder="Size" value={group.name} onChange={(e) => edit(index, { name: e.target.value })} /></label>
          <label className="flex items-center gap-2 text-base"><input type="checkbox" checked={group.required} onChange={(e) => edit(index, { required: e.target.checked })} /> Customer must choose</label>
          <label className="label">Most choices allowed<input type="number" min={1} max={20} className="field w-28" value={group.maxSelect || ""} onChange={(e) => edit(index, { maxSelect: Number(e.target.value) })} /></label>
          {group.options.map((option, optionIndex) => {
            const change = (changes: Partial<typeof option>) =>
              edit(index, { options: group.options.map((o, i) => (i === optionIndex ? { ...o, ...changes } : o)) });
            return (
              <div key={optionIndex} className="flex flex-wrap items-end gap-2">
                <label className="flex-1 text-base">Choice<input className="field" value={option.name} onChange={(e) => change({ name: e.target.value })} /></label>
                <label className="w-32 text-base">Extra price (₦)<input className="field" inputMode="decimal" value={option.price} onChange={(e) => change({ price: e.target.value })} /></label>
                <button type="button" className="btn btn-outline" onClick={() => edit(index, { options: group.options.filter((_, i) => i !== optionIndex) })}>Remove</button>
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline" onClick={() => edit(index, { options: [...group.options, { name: "", price: "0" }] })}>Add choice</button>
            <button type="button" className="btn btn-outline" onClick={() => setGroups(groups.filter((_, i) => i !== index))}>Remove group</button>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn-outline" onClick={() => setGroups([...groups, { name: "", required: false, maxSelect: 1, options: [{ name: "", price: "0" }] }])}>Add a group</button>
    </fieldset>
  );
}
