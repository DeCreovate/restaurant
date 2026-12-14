"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/components/cart/CartProvider";
import { Container } from "@/components/ui/Container";

export function SiteHeader({ name, logoImageId }: { name: string; logoImageId: string | null }) {
  const pathname = usePathname();
  const { count } = useCart();
  const items = [
    { label: "Home", href: "/" },
    { label: "Menu", href: "/menu" },
    { label: count ? `Cart (${count})` : "Cart", href: "/cart" },
  ];

  return (
    <header className="no-print bg-leaf text-white">
      <Container className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
        <Link href="/" className="flex items-center gap-3 font-display text-xl font-bold">
          {logoImageId && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/images/${logoImageId}`} alt="" className="size-10 rounded bg-white object-contain" />
          )}
          {name}
        </Link>
        <nav aria-label="Main">
          <ul className="flex gap-6">
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={pathname === item.href ? "page" : undefined} className="block border-b-2 border-transparent py-2 hover:border-white/60 aria-[current=page]:border-plantain">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </header>
  );
}
