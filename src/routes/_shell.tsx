import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { currentUser, navItems } from "@/data/organization";
import { PrinciplesFooter } from "@/components/PrinciplesFooter";
import { useState } from "react";
import { deleteMyData, resetDemo, useAppState, useLedger } from "@/lib/app-state";
import { SourceLabel } from "@/components/SourceLabel";
import { countPending } from "@/lib/pending";

export const Route = createFileRoute("/_shell")({
  component: ShellLayout,
});

function ShellLayout() {
  const { usingSampleData, decisions } = useAppState();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const { items: ledger } = useLedger();
  const pending = countPending(
    ledger.map((l) => l.id),
    decisions,
    "pedido:",
  );
  return (
    <div className="flex min-h-screen w-full">
      <aside className="flex w-64 shrink-0 flex-col border-r border-hairline bg-surface px-5 py-7">
        <Link to="/inicio" className="px-3 font-heading text-lg font-semibold tracking-tight">
          Mycelium AI
        </Link>
        <nav className="mt-10 flex flex-col gap-1">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-accent font-medium !text-foreground" }}
            >
              <span className="flex items-center justify-between gap-2">
                {item.title}
                {item.to === "/pedidos" && pending > 0 && (
                  <span
                    className="rounded-full bg-primary px-2 py-0.5 font-mono text-[10px] text-primary-foreground"
                    aria-label={`${pending} pendientes`}
                  >
                    {pending}
                  </span>
                )}
              </span>
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 px-3 text-xs text-muted-foreground">
          <p>Bolete · agente de operaciones</p>
          <button
            type="button"
            onClick={() => {
              resetDemo();
              navigate({ to: "/onboarding" });
            }}
            className="self-start underline-offset-4 hover:text-foreground hover:underline"
          >
            Reiniciar demo
          </button>
          {confirming ? (
            <div role="alertdialog" aria-label="Borrar mis datos" className="flex flex-col gap-2">
              <p>
                Borra de este dispositivo tus archivos, revisiones, decisiones y apodos. No se puede
                deshacer.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await deleteMyData();
                    setConfirming(false);
                    navigate({ to: "/onboarding" });
                  }}
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  Sí, borrar todo
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="underline-offset-4 hover:text-foreground hover:underline"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="self-start underline-offset-4 hover:text-foreground hover:underline"
            >
              Borrar mis datos
            </button>
          )}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-end gap-4 border-b border-hairline px-10">
          <SourceLabel sample={usingSampleData} />
          <span className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{currentUser.name}</span> ·{" "}
            {currentUser.role} · {currentUser.company}
          </span>
        </header>
        <main className="flex-1">
          <Outlet />
        </main>
        <PrinciplesFooter />
      </div>
    </div>
  );
}
