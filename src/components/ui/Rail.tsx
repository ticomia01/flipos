"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV: { href: string; label: string; soon?: boolean }[] = [
  { href: "/painel", label: "Painel" },
  { href: "/imoveis", label: "Imóveis" },
  { href: "/calculadora", label: "Calculadora" },
  { href: "/fornecedores", label: "Fornecedores" },
  { href: "/configuracoes", label: "Configurações" },
];

function Links({ hideSoon }: { hideSoon?: boolean }) {
  const path = usePathname();
  return NAV.filter((n) => !(hideSoon && n.soon)).map((n) =>
    n.soon ? (
      <a key={n.href} aria-disabled="true" title="Em breve">
        {n.label} <span>em breve</span>
      </a>
    ) : (
      <Link
        key={n.href}
        href={n.href}
        aria-current={path.startsWith(n.href) ? "page" : undefined}
      >
        {n.label}
      </Link>
    ),
  );
}

export function Rail({
  orgName,
  userName,
  plan,
  children,
}: {
  orgName: string;
  userName: string;
  plan: string;
  children?: React.ReactNode;
}) {
  return (
    <aside className="rail">
      <div className="mark">
        Flip<b>OS</b>
      </div>
      <div className="org" style={{ cursor: "default" }}>
        <b>{orgName}</b> · {plan === "pro" ? "Pro" : "Grátis"}
      </div>
      <nav className="nav" aria-label="Principal">
        <Links />
      </nav>
      <div className="me">
        <span className="av">{userName.slice(0, 1).toUpperCase()}</span>
        <span style={{ flex: 1 }}>{userName}</span>
        {children}
      </div>
    </aside>
  );
}

export function MobileTabs() {
  return (
    <nav className="mobtop" aria-label="Seções">
      <Links hideSoon />
    </nav>
  );
}
