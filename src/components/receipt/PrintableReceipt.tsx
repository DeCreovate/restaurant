"use client";

import { Download, Printer } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

/** Wraps a receipt with paper size, print and PDF controls. */
export function PrintableReceipt({ children, pdfHref }: { children: ReactNode; pdfHref: string }) {
  const [thermal, setThermal] = useState(false);
  const area = useRef<HTMLDivElement>(null);

  function print() {
    const style = document.createElement("style");
    if (thermal) {
      // Make the page exactly as long as the receipt, so the roll is not wasted.
      const height = area.current?.querySelector(".receipt")?.getBoundingClientRect().height ?? 600;
      style.textContent = `@page { size: 80mm ${Math.ceil((height * 25.4) / 96) + 12}mm; margin: 4mm; }`;
      document.head.append(style);
      window.addEventListener("afterprint", () => style.remove(), { once: true });
    }
    window.print();
  }

  return (
    <div>
      <div className="no-print mb-5 flex flex-wrap items-center justify-center gap-3">
        <label className="flex items-center gap-2 text-base">
          Paper
          <select className="field mt-0 w-auto" value={thermal ? "thermal" : "a4"} onChange={(e) => setThermal(e.target.value === "thermal")}>
            <option value="a4">A4</option>
            <option value="thermal">80mm thermal</option>
          </select>
        </label>
        <button type="button" className="btn btn-dark" onClick={print}><Printer aria-hidden className="size-5" /> Print receipt</button>
        <a className="btn btn-outline" href={pdfHref}><Download aria-hidden className="size-5" /> Download PDF</a>
      </div>
      <div ref={area} className={thermal ? "paper-thermal" : ""}>{children}</div>
    </div>
  );
}
