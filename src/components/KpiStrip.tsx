import { useMemo } from "react";
import { useLedger, useSources } from "@/lib/app-state";
import { alsoSeen } from "@/lib/also-seen";
import { kpis } from "@/lib/design";
import { formatSoles } from "@/lib/money";
import { useToday } from "@/lib/use-today";

/** S/ en riesgo at display size, then the counts (ADR-003 D3). */
export function KpiStrip() {
  const { items, more, live } = useLedger();
  const { chat, stock } = useSources();
  const today = useToday(live);
  const seen = useMemo(() => alsoSeen(chat, stock, today), [chat, stock, today]);
  const k = kpis([...items, ...more], seen);
  const small: [string, number][] = [
    ["contradicciones", k.contradictions],
    ["promesas abiertas", k.promises],
    ["pedidos vencidos", k.overdue],
    ["sobreventas", k.oversold],
  ];
  return (
    <section
      aria-label="Resumen"
      className="mt-8 rounded-2xl border border-hairline bg-surface p-6"
    >
      <p className="text-sm text-muted-foreground">S/ en riesgo</p>
      <p className="mt-1 font-heading text-5xl font-semibold tracking-tight sm:text-6xl">
        {k.atRisk === null ? "Sin precio" : formatSoles(k.atRisk)}
      </p>
      <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {small.map(([label, n]) => (
          <div key={label}>
            <dd className="font-heading text-2xl font-semibold">{n}</dd>
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}
