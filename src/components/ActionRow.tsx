import type { ReactNode } from "react";
import { rowActions, type RowKind } from "@/lib/design";
import { setDecision, useAppState, type DecisionStatus } from "@/lib/app-state";

const toStatusByIndex: DecisionStatus[] = ["aprobado", "asignado", "pospuesto"];
const doneFirst: Record<RowKind, string> = {
  supplier: "Proveedor avisado",
  rule: "Reconfirmada",
  owner: "Aprobado",
};
const done: Partial<Record<DecisionStatus, string>> = {
  asignado: "Asignado",
  pospuesto: "Pospuesto",
};

export function ActionRow({
  id,
  children,
  label,
  stacked = false,
  kind = "owner",
}: {
  id: string;
  children: ReactNode;
  label: string;
  stacked?: boolean;
  kind?: RowKind;
}) {
  const { decisions } = useAppState();
  const key = `inicio:${id}`;
  const status = decisions[key] ?? "pendiente";
  const closed = status !== "pendiente";
  const actions = rowActions(kind);
  if (closed) {
    return (
      <li className="flex items-center justify-between gap-4 rounded-lg px-4 py-2 text-[13px] text-muted-foreground">
        <span className="truncate">
          {status === "aprobado" ? doneFirst[kind] : (done[status] ?? "Cerrado")} · {label}
        </span>
        <button
          type="button"
          onClick={() => setDecision(key, "pendiente")}
          className="shrink-0 font-medium text-primary hover:underline"
        >
          Deshacer
        </button>
      </li>
    );
  }
  return (
    <li
      className={`${stacked ? "flex flex-col gap-2" : "grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4"} rounded-lg border border-hairline bg-background px-4 py-3`}
    >
      <div className="min-w-0 text-[15px]">{children}</div>
      <div className={`flex shrink-0 flex-wrap gap-1 ${stacked ? "-ml-2.5" : ""}`}>
        {actions.map((a, i) => (
          <button
            key={a}
            type="button"
            onClick={() => setDecision(key, toStatusByIndex[i]!)}
            aria-label={`${a}: ${label}`}
            className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {a}
          </button>
        ))}
      </div>
    </li>
  );
}
