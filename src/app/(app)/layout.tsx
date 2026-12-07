import { Suspense } from "react";
import { MobileTabs, Rail } from "@/components/ui/Rail";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { signOut } from "@/lib/actions/auth";
import { requireSession } from "@/lib/session";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense
      fallback={
        <main className="auth">
          <p className="c">Carregando o FlipOS…</p>
        </main>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}

async function AppShell({ children }: { children: React.ReactNode }) {
  const { user, org, backend } = await requireSession();
  return (
    <div className="app">
      <Rail
        orgName={org?.name ?? "Nova conta"}
        userName={user.name}
        plan={org?.plan ?? "free"}
      >
        <form action={signOut}>
          <button className="mini" type="submit">
            Sair
          </button>
        </form>
      </Rail>
      <main>
        <div className="top">
          <div className="crumb">{org?.name ?? "FlipOS"}</div>
          <div className="tr">
            {backend.mode === "memory" ? (
              <span className="pill d">Demonstração</span>
            ) : null}
            <ThemeToggle />
          </div>
        </div>
        <MobileTabs />
        {children}
      </main>
    </div>
  );
}
