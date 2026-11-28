import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { parseChatExport, parseSheetCsv } from "@/engine";
import { useAppState, useLedger, useSources } from "@/lib/app-state";
import { clientSummaries } from "@/lib/clients";
import { formatSoles } from "@/lib/money";
import { plural } from "@/lib/read-files";
import { useToday } from "@/lib/use-today";

export const Route = createFileRoute("/_shell/clientes")({
  head: () => ({
    meta: [
      { title: "Clientes · Bolete" },
      { name: "description", content: "Cada cliente de tu planilla con lo que está en riesgo." },
      { property: "og:title", content: "Clientes · Bolete" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Clientes,
});

function Clientes() {
  const { aliases } = useAppState();
  const { items, more, live } = useLedger();
  const { chat, stock } = useSources();
  const today = useToday(live);
  const list = useMemo(() => {
    try {
      return clientSummaries({
        rows: parseSheetCsv(stock),
        msgs: parseChatExport(chat),
        items: [...items, ...more],
        today,
        aliases,
      });
    } catch {
      return [];
    }
  }, [chat, stock, items, more, today, aliases]);

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 md:px-10 py-8 md:py-14">
      <p className="text-sm text-muted-foreground">Clientes</p>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">
        ¿Qué clientes tienen más en riesgo?
      </h1>
      {list.length === 0 ? (
        <p className="mt-10 text-muted-foreground">
          La planilla no tiene clientes. Agrega la columna cliente y vuelve a revisar.
        </p>
      ) : (
        <ul className="mt-10 flex flex-col gap-4">
          {list.map((c) => (
            <li key={c.name} className="rounded-2xl border border-hairline bg-surface p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="font-heading text-xl font-semibold">{c.name}</h2>
                <p className="font-mono text-lg">
                  {c.atRisk === null ? "Sin precio" : `${formatSoles(c.atRisk)} en riesgo`}
                </p>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {plural(c.rows, "fila", "filas")} ·{" "}
                {plural(c.items.length, "contradicción", "contradicciones")} ·{" "}
                {plural(c.promises.length, "promesa abierta", "promesas abiertas")} ·{" "}
                {plural(c.overdue.length, "fila vencida", "filas vencidas")}
              </p>
              {c.items.length > 0 && (
                <Link
                  to="/pedidos"
                  search={{ cliente: c.name }}
                  className="mt-3 inline-block text-sm underline underline-offset-4 hover:text-foreground"
                >
                  Ver pedidos de {c.name}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
