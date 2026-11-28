import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useAppState, useLedger } from "@/lib/app-state";
import { rules } from "@/data/rules";
import { lateSuppliers, ownerDecisions } from "@/data/inicio";
import { KpiStrip } from "@/components/KpiStrip";
import { ActionRow } from "@/components/ActionRow";
import { needsReconfirmation } from "@/lib/rule-status";
import { chatLabel } from "@/lib/to-ui";
import { spanishDates } from "@/lib/design";

export const Route = createFileRoute("/_shell/inicio")({
  head: () => ({
    meta: [
      { title: "Inicio de operaciones · Bolete" },
      { name: "description", content: "Solo las excepciones de hoy en Distribuidora Andina." },
      { property: "og:title", content: "Inicio de operaciones · Bolete" },
      {
        property: "og:description",
        content: "Solo las excepciones de hoy en Distribuidora Andina.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Inicio,
});

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-hairline bg-surface p-6">
      <h2 className="font-heading text-base font-semibold">{title}</h2>
      <ul className="mt-4 flex flex-col gap-2">{children}</ul>
    </section>
  );
}

function Inicio() {
  const flagged = rules.filter((r) => needsReconfirmation(r));
  const { items: ledger } = useLedger();
  const { decisions } = useAppState();
  const open = ledger.filter((i) => (decisions[`pedido:${i.id}`] ?? "pendiente") === "pendiente");
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 md:px-10 py-8 md:py-14">
      <nav aria-label="Ruta" className="text-sm text-muted-foreground">
        Mycelium <span aria-hidden>›</span> Operaciones
      </nav>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">
        Inicio de operaciones
      </h1>
      <p className="mt-2 text-muted-foreground">Solo lo que se salió de lo normal hoy.</p>
      <KpiStrip />

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-6">
          <Group title="Contradicciones de hoy">
            {open.length === 0 && (
              <li className="text-sm text-muted-foreground">
                Ya revisaste todas las contradicciones de hoy.
              </li>
            )}
            {open.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4 rounded-lg px-3 py-2 hover:bg-accent/50"
              >
                <div className="min-w-0">
                  <Link to="/pedidos" className="hover:underline">
                    {spanishDates(item.summary)}
                  </Link>
                  <p className="mt-1 font-mono text-[13px] text-muted-foreground">
                    {chatLabel(item.chat)} · Planilla · fila {item.sheet.row}
                  </p>
                </div>
                <Link
                  to="/pedidos"
                  className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Revisar
                </Link>
              </li>
            ))}
          </Group>
          <Group title="Proveedores atrasados">
            {lateSuppliers.map((s) => (
              <ActionRow key={s.id} id={s.id} kind="supplier" label={s.text}>
                {s.text}
              </ActionRow>
            ))}
          </Group>
          <Group title="Reglas por reconfirmar">
            {flagged.map((r) => (
              <ActionRow key={r.id} id={r.id} kind="rule" label={`${r.client}: ${r.rule}`}>
                <Link to="/reglas" search={{ cliente: r.client }} className="hover:underline">
                  {r.client}: {r.rule}
                </Link>
              </ActionRow>
            ))}
          </Group>
        </div>
        <aside className="self-start rounded-xl border border-hairline bg-surface p-6">
          <h2 className="font-heading text-base font-semibold">
            Decisiones que solo tú puedes tomar
          </h2>
          <ul className="mt-4 flex flex-col gap-2">
            {ownerDecisions.map((d) => (
              <ActionRow key={d.id} id={d.id} kind="owner" label={d.text} stacked>
                {d.text}
              </ActionRow>
            ))}
          </ul>
          <p className="mt-4 text-[13px] text-muted-foreground">Pasan a tu foco de la mañana</p>
        </aside>
      </div>
    </div>
  );
}
