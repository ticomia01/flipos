"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  ["", "Negócio e cenários"],
  ["/avaliar", "Avaliar"],
  ["/obra", "Obra"],
] as const;

/** Abas da ficha do imóvel. Cada aba é uma rota: /imoveis/[id], /avaliar, /obra. */
export function FichaTabs({ id }: { id: string }) {
  const path = usePathname();
  const base = `/imoveis/${id}`;
  return (
    <nav className="tabs" aria-label="Seções do imóvel">
      {TABS.map(([suffix, label]) => {
        const href = base + suffix;
        const on = suffix ? path.startsWith(href) : path === base;
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
