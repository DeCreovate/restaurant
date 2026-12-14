import { formatNaira } from "@/lib/money";

type Totals = { subtotalKobo: number; discountKobo: number; deliveryFeeKobo: number; totalKobo: number };

export function OrderTotals({ totals }: { totals: Totals }) {
  const rows = [
    ["Subtotal", formatNaira(totals.subtotalKobo)],
    ["Delivery fee", formatNaira(totals.deliveryFeeKobo)],
    ["Discount", totals.discountKobo ? `-${formatNaira(totals.discountKobo)}` : formatNaira(0)],
  ];
  return (
    <dl className="space-y-1">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt>{label}</dt>
          <dd className="tabular-nums">{value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 border-t border-line pt-2 font-bold">
        <dt>Total</dt>
        <dd className="tabular-nums">{formatNaira(totals.totalKobo)}</dd>
      </div>
    </dl>
  );
}
