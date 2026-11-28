import { createFileRoute, Link } from "@tanstack/react-router";
import { Citations, MissingTags } from "@/components/ledger/Citations";
import { useEffect, useMemo, useState } from "react";
import {
  dismissItem,
  markJustOnboarded,
  restoreItem,
  setLoadedFiles,
  useAppState,
  useLedger,
  useSources,
} from "@/lib/app-state";
import { findOpenPromises, parseChatExport, type OpenPromise } from "@/engine";
import { formatSoles, moneyAtRisk, totalAtRisk } from "@/lib/money";
import { shortTimestamp } from "@/lib/to-ui";
import { waLink } from "@/lib/whatsapp";
import { SourceMap } from "@/components/SourceMap";
import { buildReport, fallbackText } from "@/lib/report";
import { checkSheetText, plural } from "@/lib/read-files";
import type { Contradiction } from "@/data/ledger";
import { compareRuns, itemKey } from "@/lib/history";
import { buildIcs, correctedSheetCsv, downloadText } from "@/lib/exports";
import { formatUsd, reviewSpend } from "@/lib/pricing";
import { runReview } from "@/lib/review";
import { fetchSheetCsv } from "@/lib/sheets.functions";
import { AskBolete } from "@/components/AskBolete";
import { ClientAliases } from "@/components/ClientAliases";

export const Route = createFileRoute("/_shell/radiografia")({
  head: () => ({
    meta: [
      { title: "Radiografía del día uno · Bolete" },
      {
        name: "description",
        content: "Las contradicciones que Bolete encontró en tus datos al conectarse.",
      },
      { property: "og:title", content: "Radiografía del día uno · Bolete" },
      {
        property: "og:description",
        content: "Las contradicciones que Bolete encontró en tus datos al conectarse.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Radiografia,
});

function Radiografia() {
  const { justOnboarded, ledger: result, askSpend } = useAppState();
  const { items: ledger, more, hidden, run, detecting, emptyMessage, fellBack } = useLedger();
  const { stock } = useSources();
  const all = [...ledger, ...more];
  const dated = all.filter((c) => /^\d{4}-\d{2}-\d{2}$/.test(c.sheet.fecha_entrega ?? "")).length;
  const spend = run ? reviewSpend(run, askSpend) : null;
  const [showMore, setShowMore] = useState(false);
  const [forming, setForming] = useState(justOnboarded);
  if (justOnboarded && !forming) setForming(true);

  useEffect(() => {
    if (!forming) return;
    markJustOnboarded(false);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setForming(false), reduced ? 0 : 1500);
    return () => window.clearTimeout(t);
  }, [forming]);

  if (forming || detecting) {
    return (
      <section className="mx-auto max-w-5xl px-10 py-14" aria-live="polite">
        <p className="text-sm text-muted-foreground">
          {detecting ? "Bolete está leyendo tus archivos" : "Conectando tus fuentes"}
        </p>
        <div className="mt-6 animate-fade-out-late">
          <SourceMap fast />
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-10 py-14">
      <div>
        <p className="text-sm text-muted-foreground">Radiografía del día uno</p>
      </div>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">
        {ledger.length === 0
          ? (emptyMessage ?? "No encontré contradicciones entre este chat y esta planilla")
          : `Antes de que preguntes, encontré ${ledger.length} ${ledger.length === 1 ? "contradicción" : "contradicciones"} en tus datos`}
      </h1>
      {totalAtRisk(ledger) !== null && (
        <p className="mt-3 text-base text-muted-foreground">
          Hay{" "}
          <span className="font-mono font-medium text-foreground">
            {formatSoles(totalAtRisk(ledger)!)}
          </span>{" "}
          en pedidos que pueden fallar, según los precios de tu planilla.
        </p>
      )}
      {fellBack && (
        <p className="mt-3 text-sm text-muted-foreground">
          {fallbackText(result?.fallbackReason)} Te muestro datos de ejemplo.
        </p>
      )}
      <ol className="mt-10 flex flex-col gap-6">
        {ledger.map((item, i) => (
          <XrayItem key={item.id} item={item} n={i + 1} delay={0.2 + i * 0.5} />
        ))}
      </ol>
      {hidden.length > 0 && <HiddenItems items={hidden} />}
      {more.length > 0 && (
        <div className="mt-8">
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            aria-expanded={showMore}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {showMore
              ? "Ocultar las que guardé"
              : `Guardé ${more.length} ${more.length === 1 ? "contradicción más" : "contradicciones más"} para no saturarte hoy`}
          </button>
          {showMore && (
            <ol className="mt-6 flex flex-col gap-6">
              {more.map((item, i) => (
                <XrayItem key={item.id} item={item} n={ledger.length + i + 1} delay={0} />
              ))}
            </ol>
          )}
        </div>
      )}
      <SinceLast />
      <OpenPromises />
      <AskBolete />
      <ClientAliases />
      {run && (
        <details className="mt-10 rounded-xl border border-hairline bg-surface px-6 py-4 text-sm">
          <summary className="cursor-pointer font-medium">Cómo lo revisé</summary>
          <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-muted-foreground">
            <dt>Leí</dt>
            <dd>
              {plural(run.messages, "mensaje", "mensajes")} y {plural(run.rows, "fila", "filas")},
              en tu navegador
            </dd>
            {run.media && (
              <>
                <dt>Audios y fotos</dt>
                <dd>
                  Leí {run.media.read} de {run.media.sent} con Gemini, porque lo pediste. Las citas
                  los marcan como "(audio transcrito)" o "(foto leída)".
                  {run.media.lines && run.media.lines.length > 0 && (
                    <ul className="mt-2 flex flex-col gap-1">
                      {run.media.lines.map((l) => (
                        <li key={l.lineNo}>
                          <span className="font-mono text-xs">Línea {l.lineNo}</span> ·{" "}
                          {l.via === "audio" ? "audio" : "foto"}: “{l.textEs}”
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </>
            )}
            <dt>Comparé</dt>
            <dd>
              {plural(run.pairs, "par", "pares")} mensaje–fila que nombran el mismo cliente o
              producto. Solo esos pares salieron de tu equipo.
            </dd>
            <dt>Modelo</dt>
            <dd className="font-mono text-xs">
              {run.model} · {(run.latencyMs / 1000).toFixed(1)} s · {run.tokensIn}+{run.tokensOut}{" "}
              tokens
            </dd>
            {spend && (
              <>
                <dt>Tiempo y costo</dt>
                <dd>
                  Revisé en {spend.seconds.toFixed(1)} s · {spend.tokens.toLocaleString("es-PE")}{" "}
                  tokens
                  {spend.usd !== null && <> · ≈ {formatUsd(spend.usd)}</>}
                  {askSpend && <> (incluye {plural(askSpend.calls, "pregunta", "preguntas")})</>}.
                  Precio público de Gemini, sin impuestos.
                </dd>
              </>
            )}
            <dt>Instrucciones</dt>
            <dd className="font-mono text-xs">
              {run.promptId} · {run.promptHash.slice(0, 12)}
            </dd>
          </dl>
        </details>
      )}
      <ReReadSheet />
      <div className="mt-10 flex flex-wrap items-center justify-end gap-4">
        {all.length > 0 && (
          <button
            type="button"
            onClick={() =>
              downloadText(
                `bolete-planilla-corregida-${today()}.csv`,
                correctedSheetCsv(stock, all),
                "text/csv;charset=utf-8",
              )
            }
            className="rounded-lg border border-hairline bg-background px-5 py-2.5 text-sm font-medium hover:bg-accent"
          >
            Descargar planilla corregida
          </button>
        )}
        {dated > 0 && (
          <button
            type="button"
            onClick={() =>
              downloadText(
                `bolete-recordatorios-${today()}.ics`,
                buildIcs(all),
                "text/calendar;charset=utf-8",
              )
            }
            className="rounded-lg border border-hairline bg-background px-5 py-2.5 text-sm font-medium hover:bg-accent"
          >
            Agregar {plural(dated, "recordatorio", "recordatorios")} al calendario
          </button>
        )}
        <button
          type="button"
          onClick={() => download(buildReport({ items: ledger, more, run, date: today() }))}
          className="rounded-lg border border-hairline bg-background px-5 py-2.5 text-sm font-medium hover:bg-accent"
        >
          Descargar informe
        </button>
        <Link
          to="/pedidos"
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Revisar pedidos en riesgo
        </Link>
      </div>
    </section>
  );
}

function XrayItem({ item, n, delay }: { item: Contradiction; n: number; delay: number }) {
  return (
    <li
      className="animate-fade-up rounded-xl border border-hairline bg-surface p-6"
      style={{ animationDelay: `${delay}s` }}
    >
      <p className="font-mono text-xs text-muted-foreground">{String(n).padStart(2, "0")}</p>
      <p className="mt-2 text-base font-medium leading-relaxed">{item.summary}</p>
      {moneyAtRisk(item) !== null && (
        <p className="mt-1 text-sm text-muted-foreground">
          En riesgo: <span className="font-mono">{formatSoles(moneyAtRisk(item)!)}</span>
        </p>
      )}
      <div className="mt-5">
        <Citations item={item} />
      </div>
      {item.missing.length > 0 && (
        <div className="mt-4">
          <MissingTags missing={item.missing} />
        </div>
      )}
      <button
        type="button"
        onClick={() => dismissItem(itemKey(item))}
        className="mt-4 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        No es una contradicción
      </button>
    </li>
  );
}

/** R22: what Rosa marked as not a contradiction, with an undo. */
function HiddenItems({ items }: { items: Contradiction[] }) {
  return (
    <div className="mt-6 rounded-lg border border-hairline bg-surface px-4 py-3 text-sm text-muted-foreground">
      <p>
        Ocultaste {plural(items.length, "contradicción", "contradicciones")}. No vuelve a aparecer
        en las próximas revisiones.
      </p>
      <ul className="mt-2 flex flex-col gap-1">
        {items.map((c) => (
          <li key={itemKey(c)} className="flex items-baseline justify-between gap-4">
            <span className="truncate">{c.summary}</span>
            <button
              type="button"
              onClick={() => restoreItem(itemKey(c))}
              className="shrink-0 font-medium text-primary underline-offset-4 hover:underline"
            >
              Deshacer
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** R25: read the shared Google Sheets link again and redo the review with the same chat. */
function ReReadSheet() {
  const { sheetLink, sources, files, ledger } = useAppState();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!sheetLink || !sources) return null;
  const reread = async () => {
    setBusy(true);
    setError("");
    const res = await fetchSheetCsv({ data: { link: sheetLink } }).catch(() => ({
      ok: false as const,
      error: "No pude leer el link. Intenta de nuevo.",
    }));
    const check = res.ok ? checkSheetText(res.csv) : { ok: false as const, error: res.error };
    setBusy(false);
    if (!check.ok) return setError(check.error);
    setLoadedFiles({ ...files, stockSummary: check.summary });
    const keep = ledger?.source === "live" ? ledger.run?.media : undefined;
    void runReview(sources.chat, check.text, [], keep, sources);
  };
  return (
    <div className="mt-10 flex flex-wrap items-center gap-4 text-sm">
      <button
        type="button"
        disabled={busy}
        onClick={() => void reread()}
        className="rounded-lg border border-hairline bg-background px-5 py-2.5 font-medium hover:bg-accent disabled:opacity-60"
      >
        {busy ? "Leyendo la planilla…" : "Volver a leer la planilla"}
      </button>
      <span className="text-muted-foreground">
        Leo de nuevo tu Google Sheets y comparo con esta revisión.
      </span>
      {error && (
        <p role="alert" className="w-full text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** R18: what changed since the previous live review. Nothing shows on the first one. */
export function SinceLast() {
  const { previous, ledger } = useAppState();
  const live = ledger?.source === "live" ? ledger : null;
  const cmp = live
    ? compareRuns(previous?.items ?? null, [...live.items, ...(live.more ?? [])])
    : null;
  if (!cmp || !previous) return null;
  const when = new Date(previous.at).toLocaleString("es-PE", {
    dateStyle: "short",
    timeStyle: "short",
  });
  return (
    <section className="mt-10" aria-labelledby="since-last">
      <h2 id="since-last" className="font-heading text-lg font-semibold">
        Desde tu última revisión
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Comparé con lo que subiste el {when}: {plural(cmp.nuevas.length, "nueva", "nuevas")},{" "}
        {cmp.siguen.length} {cmp.siguen.length === 1 ? "sigue" : "siguen"},{" "}
        {plural(cmp.resueltas.length, "resuelta", "resueltas")}.
      </p>
      {cmp.resueltas.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {cmp.resueltas.map((c) => (
            <li
              key={c.id}
              className="rounded-xl border border-hairline bg-surface px-5 py-3 text-sm"
            >
              Resuelta: {c.summary}
              <span className="ml-2 font-mono text-xs text-muted-foreground">
                {c.sheet.sku} · {c.sheet.cliente}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** R14: someone said they would get back and never wrote again. Outside the 3-item limit. */
function OpenPromises() {
  const { chat } = useSources();
  const open = useMemo<OpenPromise[]>(() => {
    try {
      return findOpenPromises(parseChatExport(chat));
    } catch {
      return [];
    }
  }, [chat]);
  if (open.length === 0) return null;
  return (
    <section className="mt-10" aria-labelledby="open-promises">
      <h2 id="open-promises" className="font-heading text-lg font-semibold">
        {open.length === 1 ? "1 promesa sin respuesta" : `${open.length} promesas sin respuesta`}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Alguien quedó en avisar y no volvió a escribir en el chat. Es un supuesto: puede haber
        respondido por otro lado.
      </p>
      <ul className="mt-4 flex flex-col gap-3">
        {open.map((p) => (
          <li key={p.messageId} className="rounded-xl border border-hairline bg-surface p-5">
            <p className="text-sm">&ldquo;{p.quote}&rdquo;</p>
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              Chat línea {p.lineNo} · {p.author} · {shortTimestamp(p.ts)} · Supuesto
            </p>
            <div className="mt-3 flex items-center justify-between gap-3">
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
    </section>
  );
}

const today = () => new Date().toISOString().slice(0, 10);

function download(markdown: string) {
  const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `bolete-radiografia-${today()}.md`;
  a.click();
  URL.revokeObjectURL(url);
}
