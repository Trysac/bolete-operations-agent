import { useMemo } from "react";
import { useLedger, useSources } from "@/lib/app-state";
import { alsoSeen } from "@/lib/also-seen";
import { formatDay } from "@/lib/dates";
import { formatSoles } from "@/lib/money";
import { restockForOversold } from "@/lib/restock";
import { useToday } from "@/lib/use-today";
import { shortTimestamp } from "@/lib/to-ui";
import { waLink } from "@/lib/whatsapp";

/** "También vi": open promises, overdue rows and oversold SKUs. Outside the 3-item limit. */
export function AlsoSeen() {
  const { chat, stock } = useSources();
  const { live } = useLedger();
  const today = useToday(live);
  const { promises, overdue, oversold } = useMemo(
    () => alsoSeen(chat, stock, today),
    [chat, stock, today],
  );
  if (promises.length + overdue.length + oversold.length === 0) return null;
  return (
    <section className="mt-10" aria-labelledby="also-seen">
      <h2 id="also-seen" className="font-heading text-lg font-semibold">
        También vi
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Lo reviso sin modelo, con reglas fijas. Son supuestos: puede haber pasado por otro lado.
      </p>
      {promises.length > 0 && (
        <div className="mt-6">
          <h3 className="text-base font-semibold">
            {promises.length === 1
              ? "1 promesa sin respuesta"
              : `${promises.length} promesas sin respuesta`}
          </h3>
          <ul className="mt-3 flex flex-col gap-3">
            {promises.map((p) => (
              <li key={p.messageId} className="rounded-xl border border-hairline bg-surface p-5">
                <p className="text-sm">&ldquo;{p.quote}&rdquo;</p>
                <p className="mt-1 font-mono text-[13px] text-muted-foreground">
                  Chat línea {p.lineNo} · {p.author} · {shortTimestamp(p.ts)} · Supuesto
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">{p.draftEs}</p>
                  <a
                    href={waLink(p.draftEs)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Recordar en WhatsApp
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {overdue.length > 0 && (
        <div className="mt-6">
          <h3 className="text-base font-semibold">
            {overdue.length === 1 ? "1 pedido vencido" : `${overdue.length} pedidos vencidos`}
          </h3>
          <ul className="mt-3 flex flex-col gap-3">
            {overdue.map((o) => (
              <li key={o.rowNo} className="rounded-xl border border-hairline bg-surface p-5">
                <p className="text-sm">
                  {o.product || o.sku}
                  {o.client ? ` para ${o.client}` : ""}: era para el {formatDay(o.dueDate)} y no vi
                  que llegara.
                </p>
                <p className="mt-1 font-mono text-[13px] text-muted-foreground">
                  Planilla fila {o.rowNo} ·{" "}
                  {o.lastMention
                    ? `Último mensaje: chat línea ${o.lastMention.lineNo} · ${o.lastMention.author} · ${shortTimestamp(o.lastMention.ts)}`
                    : "El chat no lo nombra"}{" "}
                  · Supuesto
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {oversold.length > 0 && (
        <div className="mt-6">
          <h3 className="text-base font-semibold">
            {oversold.length === 1
              ? "1 producto sobrevendido"
              : `${oversold.length} productos sobrevendidos`}
          </h3>
          <ul className="mt-3 flex flex-col gap-3">
            {oversold.map((o) => {
              const restock = restockForOversold(o);
              return (
                <li key={o.sku} className="rounded-xl border border-hairline bg-surface p-5">
                  <p className="text-sm">
                    {o.product || o.sku}: pedidos por {o.demand} y hay {o.stock} en stock. Faltan{" "}
                    {o.shortfall}
                    {o.atRisk !== null && (
                      <>
                        , <span className="font-mono">{formatSoles(o.atRisk)}</span> en riesgo
                      </>
                    )}
                    .
                  </p>
                  <p className="mt-1 font-mono text-[13px] text-muted-foreground">
                    Planilla filas {o.rows.map((r) => r.rowNo).join(", ")}
                  </p>
                  {restock && (
                    <p className="mt-2 text-sm">
                      <span className="rounded-md border border-hairline px-2 py-0.5 text-[13px] text-muted-foreground">
                        Borrador
                      </span>{" "}
                      {restock.text}, fila {restock.row}. No cambia nada hasta que lo hagas tú.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
