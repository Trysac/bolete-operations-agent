import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { setDecision, useAppState } from "@/lib/app-state";
import { toast } from "sonner";
import { clients, rules, type ClientRule } from "@/data/rules";
import { reglasTitle } from "@/lib/design";
import { ageInDays, formatAge, needsReconfirmation } from "@/lib/rule-status";

export const Route = createFileRoute("/_shell/reglas")({
  validateSearch: (search: Record<string, unknown>): { cliente?: string } =>
    typeof search["cliente"] === "string" ? { cliente: search["cliente"] } : {},
  head: () => ({
    meta: [
      { title: "Reglas de clientes · Bolete" },
      {
        name: "description",
        content: "Cómo atender a cada cliente, con la cita de quien lo dijo.",
      },
      { property: "og:title", content: "Reglas de clientes · Bolete" },
      {
        property: "og:description",
        content: "Cómo atender a cada cliente, con la cita de quien lo dijo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Reglas,
});

function Reglas() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const selected = clients.find((c) => c === search.cliente) ?? clients[0];
  const list = rules.filter((r) => r.client === selected);

  return (
    <section className="mx-auto max-w-4xl px-4 sm:px-6 md:px-10 py-8 md:py-14">
      <p className="text-sm text-muted-foreground">Reglas de clientes</p>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">
        {reglasTitle(selected ?? "tus clientes")}
      </h1>
      <div className="mt-8 flex gap-2" role="tablist" aria-label="Cliente">
        {clients.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={c === selected}
            onClick={() => navigate({ to: ".", search: { cliente: c } })}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              c === selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-hairline hover:bg-accent"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <ul className="mt-8 flex flex-col gap-4">
        {list.map((r) => (
          <RuleCard key={r.id} rule={r} />
        ))}
      </ul>
    </section>
  );
}

function RuleCard({ rule }: { rule: ClientRule }) {
  const [open, setOpen] = useState(false);
  const { decisions } = useAppState();
  const sent = decisions[`regla:${rule.id}`] === "aprobado";
  const setSent = (v: boolean) => setDecision(`regla:${rule.id}`, v ? "aprobado" : "pendiente");
  const stale = needsReconfirmation(rule);
  const age = ageInDays(rule.saidOn);

  return (
    <li className="rounded-xl border border-hairline bg-surface p-6" aria-label={rule.rule}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-heading text-lg font-semibold">{rule.rule}</p>
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span className="rounded-full bg-accent px-2.5 py-0.5 font-mono text-primary">
              {rule.boundTo}
            </span>
            <span className="text-muted-foreground">{formatAge(age)}</span>
          </div>
        </div>
        {stale && (
          <span className="shrink-0 rounded-full border border-primary px-3 py-1 text-xs font-medium text-primary">
            {sent ? "Reconfirmación aprobada" : "Reconfirmar"}
          </span>
        )}
      </div>
      <blockquote className="mt-4 rounded-lg border border-hairline bg-background p-4 font-mono text-xs leading-relaxed">
        “{rule.quote}”
        <footer className="mt-2 text-muted-foreground">
          {rule.author} · {rule.channel} · {rule.timestamp}
        </footer>
      </blockquote>
      {rule.contradictedBy && (
        <blockquote className="mt-3 rounded-lg border border-hairline bg-background p-4 font-mono text-xs leading-relaxed">
          <span className="text-muted-foreground">Chat más reciente · </span>“
          {rule.contradictedBy.quote}”
          <footer className="mt-2 text-muted-foreground">
            {rule.contradictedBy.author} · {rule.contradictedBy.timestamp}
          </footer>
        </blockquote>
      )}
      {stale && !sent && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-4 rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-accent"
        >
          Pedir reconfirmación
        </button>
      )}
      {stale && !sent && open && rule.reconfirmDraft && (
        <div className="mt-4">
          <p className="text-xs font-medium text-muted-foreground">
            Esto es exactamente lo que se enviará
          </p>
          <blockquote className="mt-2 rounded-lg border-l-2 border-primary bg-background px-4 py-3 text-sm leading-relaxed">
            {rule.reconfirmDraft}
          </blockquote>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => {
                setSent(true);
                setOpen(false);
                toast("Borrador aprobado. Lo copias y lo envías tú.", {
                  action: { label: "Deshacer", onClick: () => setSent(false) },
                });
              }}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Aprobar borrador
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-hairline bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              Descartar
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
