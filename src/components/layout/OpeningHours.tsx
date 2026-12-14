import { DAY_NAMES, type DayHours } from "@/lib/hours";

export function OpeningHours({ hours }: { hours: DayHours[] }) {
  // Show Monday first.
  return (
    <dl className="max-w-xs">
      {[1, 2, 3, 4, 5, 6, 0].map((day) => (
        <div key={day} className="flex justify-between gap-4">
          <dt>{DAY_NAMES[day]}</dt>
          <dd className="tabular-nums">{hours[day].closed ? "Closed" : `${hours[day].open} to ${hours[day].close}`}</dd>
        </div>
      ))}
    </dl>
  );
}
