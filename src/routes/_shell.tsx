import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { currentUser, navItems } from "@/data/organization";
import { PrinciplesFooter } from "@/components/PrinciplesFooter";
import { useState } from "react";
import { deleteMyData, resetDemo, useAppState, useLedger } from "@/lib/app-state";
import { BoleteWordmark } from "@/components/BoleteBrand";
import { SourceLabel } from "@/components/SourceLabel";
import { countPending } from "@/lib/pending";
import { TourPanel, TourStartButton } from "@/components/Tour";

export const Route = createFileRoute("/_shell")({
  component: ShellLayout,
});

function ShellLayout() {
  const { usingSampleData, decisions } = useAppState();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { items: ledger } = useLedger();
  const pending = countPending(
    ledger.map((l) => l.id),
    decisions,
    "pedido:",
  );
  return (
    <div className="flex min-h-screen w-full flex-col md:flex-row">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <aside className="flex w-full shrink-0 flex-col border-b border-hairline bg-surface px-5 py-4 md:w-64 md:border-b-0 md:border-r md:py-7">
        <div className="flex items-center justify-between">
          <Link to="/inicio" className="px-3" aria-label="Bolete en Mycelium AI, inicio">
            <BoleteWordmark />
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-controls="menu-principal"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="rounded-lg border border-hairline px-3 py-1.5 text-sm md:hidden"
          >
            Menú
          </button>
        </div>
        <div
          id="menu-principal"
          className={`${menuOpen ? "flex" : "hidden"} flex-1 flex-col md:flex`}
        >
          <nav className="mt-6 flex flex-col gap-1 md:mt-10">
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
            <TourStartButton className="self-start" />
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
                  Borra de este dispositivo tus archivos, revisiones, decisiones y apodos. No se
                  puede deshacer.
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
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 flex-wrap items-center justify-end gap-x-4 gap-y-1 py-2 border-b border-hairline px-4 sm:px-6 md:px-10">
          <SourceLabel sample={usingSampleData} />
          <span className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{currentUser.name}</span> ·{" "}
            {currentUser.role} · {currentUser.company}
          </span>
        </header>
        <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
          <Outlet />
        </main>
        <PrinciplesFooter />
      </div>
      <TourPanel />
    </div>
  );
}
