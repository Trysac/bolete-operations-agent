import type { ReactNode } from "react";
import { setDecision, useAppState, type DecisionStatus } from "@/lib/app-state";

const actions = ["Aprobar", "Asignar", "Posponer"] as const;
type Action = (typeof actions)[number];
const toStatus: Record<Action, DecisionStatus> = { Aprobar: "aprobado", Asignar: "asignado", Posponer: "pospuesto" };
const done: Partial<Record<DecisionStatus, string>> = { aprobado: "Aprobado", asignado: "Asignado", pospuesto: "Pospuesto" };

export function ActionRow({
  id,
  children,
  label,
  stacked = false,
}: {
  id: string;
  children: ReactNode;
  label: string;
  stacked?: boolean;
}) {
  const { decisions } = useAppState();
  const key = `inicio:${id}`;
  const status = decisions[key] ?? "pendiente";
  const closed = status !== "pendiente";
  if (closed) {
    return (
      <li className="flex items-center justify-between gap-4 rounded-lg px-4 py-2 text-xs text-muted-foreground">
        <span className="truncate">
          {done[status] ?? "Cerrado"} · {label}
        </span>
        <button type="button" onClick={() => setDecision(key, "pendiente")} className="shrink-0 font-medium text-primary hover:underline">
          Deshacer
        </button>
      </li>
    );
  }
  return (
    <li className={`${stacked ? "flex flex-col gap-2" : "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4"} rounded-lg border border-hairline bg-background px-4 py-3`}>
      <div className="min-w-0 text-sm">{children}</div>
      <div className={`flex shrink-0 gap-1 ${stacked ? "-ml-2.5" : ""}`}>
        {actions.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => setDecision(key, toStatus[a])}
            aria-label={`${a}: ${label}`}
            className="rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {a}
          </button>
        ))}
      </div>
    </li>
  );
}
