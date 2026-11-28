import { createFileRoute, Link } from "@tanstack/react-router";
import { itemsOfClient } from "@/lib/clients";
import { useState } from "react";
import { toast } from "sonner";
import { confidenceOptions, tierLabels, type Contradiction, type Tier } from "@/data/ledger";
import { confidenceReason, kindLabel, spanishDates } from "@/lib/design";
import { Citations, MissingTags } from "@/components/ledger/Citations";
import {
  setDecision,
  setDraft,
  useAppState,
  useLedger,
  type DecisionStatus,
} from "@/lib/app-state";
import { redTierApprover } from "@/lib/report";
import { waLink } from "@/lib/whatsapp";
import { formatSoles, moneyAtRisk } from "@/lib/money";
import { isApprovingTooFast } from "@/lib/approval-pace";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_shell/pedidos")({
  validateSearch: (search: Record<string, unknown>): { cliente?: string } =>
    typeof search["cliente"] === "string" && search["cliente"]
      ? { cliente: search["cliente"] }
      : {},
  head: () => ({
    meta: [
      { title: "Pedidos en riesgo · Bolete" },
      {
        name: "description",
        content: "Qué pedidos de hoy están en riesgo y por qué, con sus fuentes.",
      },
      { property: "og:title", content: "Pedidos en riesgo · Bolete" },
      {
        property: "og:description",
        content: "Qué pedidos de hoy están en riesgo y por qué, con sus fuentes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pedidos,
});

type Status = DecisionStatus;

const tierStyles: Record<Tier, string> = {
  gris: "border-hairline bg-muted text-muted-foreground",
  azul: "border-primary/40 bg-accent text-primary",
  rojo: "border-destructive/40 bg-destructive/10 text-destructive",
};

const statusLabels: Record<Status, string> = {
  pendiente: "Pendiente",
  aprobado: "Aprobado",
  descartado: "Descartado",
  asignado: "Asignado",
  pospuesto: "Pospuesto",
};

function Pedidos() {
  const { decisions, drafts } = useAppState();
  const { cliente } = Route.useSearch();
  const { items: first, more } = useLedger();
  // R33: a client from /clientes shows all of its items, not only the first three.
  const ledger = cliente ? itemsOfClient([...first, ...more], cliente) : first;
  const [open, setOpen] = useState<string | null>(null);
  const [confirmItem, setConfirmItem] = useState<Contradiction | null>(null);
  const [approvals, setApprovals] = useState<number[]>([]);
  const tooFast = isApprovingTooFast(approvals);

  const setItem = (id: string, s: Status) => setDecision(`pedido:${id}`, s);

  const draftOf = (item: Contradiction) => drafts[item.id] ?? item.draft;
  const copy = async (item: Contradiction) => {
    try {
      await navigator.clipboard.writeText(draftOf(item));
      toast("Borrador copiado. Pégalo en WhatsApp.");
    } catch {
      toast("No pude copiar. Selecciona el texto y cópialo a mano.");
    }
  };

  const approve = (item: Contradiction) => {
    setItem(item.id, "aprobado");
    setApprovals((a) => [...a, Date.now()]);
    setOpen(null);
    if (item.tier === "azul") {
      toast("Borrador aprobado. Ábrelo en WhatsApp y lo envías tú.", {
        action: { label: "Deshacer", onClick: () => setItem(item.id, "pendiente") },
      });
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 md:px-10 py-8 md:py-14">
      <div>
        <p className="text-sm text-muted-foreground">Pedidos en riesgo</p>
      </div>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">
        ¿Qué pedidos de hoy están en riesgo y por qué?
      </h1>

      {cliente && (
        <p className="mt-4 text-sm text-muted-foreground">
          Solo {cliente}.{" "}
          <Link to="/pedidos" className="underline underline-offset-4 hover:text-foreground">
            Ver todos
          </Link>
        </p>
      )}

      {tooFast && (
        <p
          role="status"
          className="mt-6 rounded-xl border border-hairline bg-surface px-5 py-3 text-sm"
        >
          Estás aprobando muy rápido. Revisa cada borrador.
        </p>
      )}

      <ul className="mt-10 flex flex-col gap-6">
        {ledger.map((item) => {
          const s = decisions[`pedido:${item.id}`] ?? "pendiente";
          const expanded = open === item.id;
          return (
            <li
              key={item.id}
              className="rounded-xl border border-hairline bg-surface"
              aria-label={item.summary}
            >
              <div className="p-6">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-[13px] font-medium text-primary">
                      {kindLabel(item.kind)}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-[13px] font-medium ${tierStyles[item.tier]}`}
                    >
                      {tierLabels[item.tier]}
                    </span>
                  </span>
                  {moneyAtRisk(item) !== null && (
                    <span className="shrink-0 font-heading text-xl font-semibold">
                      {formatSoles(moneyAtRisk(item)!)}
                    </span>
                  )}
                </div>
                <p className="mt-2 font-mono text-[13px] text-muted-foreground">
                  Chat línea {item.chat.line} · {statusLabels[s]}
                </p>
                <p className="mt-3 text-base font-medium leading-relaxed">
                  {spanishDates(item.summary)}
                </p>
                <AtRisk item={item} />
                <div className="mt-5">
                  <Citations item={item} />
                </div>
                {item.missing.length > 0 && (
                  <div className="mt-4">
                    <MissingTags missing={item.missing} />
                  </div>
                )}
                {s === "pendiente" && (
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : item.id)}
                    aria-expanded={expanded}
                    className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    {expanded ? "Ocultar borrador" : "Ver borrador"}
                  </button>
                )}
                {s === "pendiente" && expanded && (
                  <div className="mt-4">
                    <label
                      htmlFor={`draft-${item.id}`}
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Esto es exactamente lo que se enviará. Puedes editarlo.
                    </label>
                    <textarea
                      id={`draft-${item.id}`}
                      value={draftOf(item)}
                      onChange={(e) => setDraft(item.id, e.target.value)}
                      rows={3}
                      className="mt-2 block w-full resize-y rounded-lg border-l-2 border-primary bg-background px-4 py-3 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    />
                    {drafts[item.id] !== undefined && drafts[item.id] !== item.draft && (
                      <button
                        type="button"
                        onClick={() => setDraft(item.id, item.draft)}
                        className="mt-1 text-xs text-muted-foreground underline-offset-4 hover:underline"
                      >
                        Volver al borrador de Bolete
                      </button>
                    )}
                    <div className="mt-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          item.tier === "rojo" ? setConfirmItem(item) : approve(item)
                        }
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        Aprobar borrador
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setItem(item.id, "descartado");
                          setOpen(null);
                        }}
                        className="rounded-lg border border-hairline bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
                      >
                        Descartar
                      </button>
                      <button
                        type="button"
                        onClick={() => void copy(item)}
                        className="rounded-lg border border-hairline bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
                      >
                        Copiar
                      </button>
                    </div>
                  </div>
                )}
                {s !== "pendiente" && (
                  <div className="mt-5 flex items-center gap-3 text-sm">
                    <span className="text-muted-foreground">
                      {s === "aprobado" ? "Borrador aprobado." : "Borrador descartado."}
                    </span>
                    {s === "aprobado" && (
                      <>
                        <a
                          href={waLink(draftOf(item), item.sheet.telefono)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-primary px-3 py-1.5 font-medium text-primary-foreground hover:bg-primary/90"
                        >
                          Abrir en WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => void copy(item)}
                          className="font-medium text-primary underline-offset-4 hover:underline"
                        >
                          Copiar borrador
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setItem(item.id, "pendiente")}
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Volver a pendiente
                    </button>
                  </div>
                )}
              </div>
              <p className="border-t border-hairline px-6 py-3 text-[13px] text-muted-foreground">
                <span className="font-medium text-foreground">
                  Confianza: {confidenceOptions.find((o) => o.value === item.confidence)?.label}.
                </span>{" "}
                {confidenceReason(item.confidence)}
              </p>
            </li>
          );
        })}
      </ul>

      <AlertDialog open={confirmItem !== null} onOpenChange={(o) => !o && setConfirmItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar aprobación</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción cambia dinero o rutas. También debe aprobar:{" "}
              {confirmItem ? redTierApprover(confirmItem.kind) : ""}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmItem) approve(confirmItem);
                setConfirmItem(null);
              }}
            >
              Aprobar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function AtRisk({ item }: { item: Contradiction }) {
  if (moneyAtRisk(item) === null) return null;
  return (
    <p className="mt-2 text-sm text-muted-foreground">
      En riesgo según el precio de la fila {item.sheet.row}
    </p>
  );
}
