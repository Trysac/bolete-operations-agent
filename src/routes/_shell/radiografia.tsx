import { createFileRoute, Link } from "@tanstack/react-router";
import { Citations, MissingTags } from "@/components/ledger/Citations";
import { useEffect, useState } from "react";
import {
  dismissItem,
  markJustOnboarded,
  restoreItem,
  setLoadedFiles,
  useAppState,
  useLedger,
  useSources,
} from "@/lib/app-state";
import { formatSoles, moneyAtRisk, totalAtRisk } from "@/lib/money";
import { restockForItem } from "@/lib/restock";
import { DigestButton } from "@/components/DigestButton";
import { AlsoSeen } from "@/components/AlsoSeen";
import { SourceMap } from "@/components/SourceMap";
import { buildReport, fallbackText } from "@/lib/report";
import { checkSheetText, plural } from "@/lib/read-files";
import type { Contradiction } from "@/data/ledger";
import { compareRuns, itemKey } from "@/lib/history";
import { buildIcs, correctedSheetCsv, downloadText } from "@/lib/exports";
import { buildVault, zipStore } from "@/lib/mycelium-export";
import { rules } from "@/data/rules";
import { formatUsd, reviewSpend } from "@/lib/pricing";
import { runReview } from "@/lib/review";
import { fetchSheetCsv } from "@/lib/sheets.functions";
import { AskBolete } from "@/components/AskBolete";
import { TryAgentDemo } from "@/components/TryAgentDemo";
import { ClientAliases } from "@/components/ClientAliases";
import { KpiStrip } from "@/components/KpiStrip";
import { kindLabel, spanishDates } from "@/lib/design";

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
  const { items: ledger, more, hidden, run, detecting, emptyMessage, fellBack, live } = useLedger();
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
      <section className="mx-auto max-w-5xl px-4 sm:px-6 md:px-10 py-8 md:py-14" aria-live="polite">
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
    <section className="mx-auto max-w-5xl px-4 sm:px-6 md:px-10 py-8 md:py-14">
      <div>
        <p className="text-sm text-muted-foreground">Radiografía del día uno</p>
      </div>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">
        {ledger.length === 0
          ? (emptyMessage ?? "No encontré contradicciones entre este chat y esta planilla")
          : `Antes de que preguntes, encontré ${ledger.length} ${ledger.length === 1 ? "contradicción" : "contradicciones"} en tus datos`}
      </h1>
      {fellBack && (
        <p className="mt-3 text-sm text-muted-foreground">
          {fallbackText(result?.fallbackReason)} Te muestro datos de ejemplo.
        </p>
      )}
      <TryAgentDemo />
      <KpiStrip />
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
      <TakeWithYou
        all={all}
        ledger={ledger}
        more={more}
        run={run}
        stock={stock}
        dated={dated}
        live={live}
      />
      <SinceLast />
      <AlsoSeen />
      <AskBolete />
      <details className="mt-10 rounded-xl border border-hairline bg-surface px-6 py-4 text-sm">
        <summary className="cursor-pointer font-medium">Ajustes: apodos de clientes</summary>
        <ClientAliases />
      </details>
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
    </section>
  );
}

type RunInfo = ReturnType<typeof useLedger>["run"];

/** R43: the review's memory as an ai-brain-starter vault Mycelium can load. */
function MyceliumExport({ all, live }: { all: Contradiction[]; live: boolean }) {
  const { decisions } = useAppState();
  return (
    <button
      type="button"
      onClick={() =>
        downloadText(
          `bolete-mycelium-${today()}.zip`,
          zipStore(buildVault({ items: all, rules, decisions, date: today(), live })),
          "application/zip",
        )
      }
      className="rounded-lg border border-hairline bg-background px-5 py-2.5 text-sm font-medium hover:bg-accent"
    >
      Exportar a Mycelium
    </button>
  );
}

/** ADR-003 D4: downloads and the digest in one action bar. */
function TakeWithYou({
  all,
  ledger,
  more,
  run,
  stock,
  dated,
  live,
}: {
  all: Contradiction[];
  ledger: Contradiction[];
  more: Contradiction[];
  run: RunInfo;
  stock: string;
  dated: number;
  live: boolean;
}) {
  return (
    <section
      aria-labelledby="llevalo"
      className="mt-10 rounded-xl border border-hairline bg-surface p-6"
    >
      <h2 id="llevalo" className="font-heading text-lg font-semibold">
        Llévalo contigo
      </h2>
      <div className="mt-4 flex flex-wrap items-center gap-3">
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
        <DigestButton items={ledger} live={live} />
        <MyceliumExport all={all} live={live} />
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
  const restock = restockForItem(item);
  return (
    <li
      className="animate-fade-up rounded-xl border border-hairline bg-surface p-6"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-start justify-between gap-4">
        <p className="flex items-center gap-2">
          <span className="font-mono text-[13px] text-muted-foreground">
            {String(n).padStart(2, "0")}
          </span>
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-[13px] font-medium text-primary">
            {kindLabel(item.kind)}
          </span>
        </p>
        {moneyAtRisk(item) !== null && (
          <p className="shrink-0 font-heading text-xl font-semibold">
            {formatSoles(moneyAtRisk(item)!)}
          </p>
        )}
      </div>
      <p className="mt-3 text-base font-medium leading-relaxed">{spanishDates(item.summary)}</p>
      <div className="mt-5">
        <Citations item={item} />
      </div>
      {item.missing.length > 0 && (
        <div className="mt-4">
          <MissingTags missing={item.missing} />
        </div>
      )}
      {restock && (
        <p className="mt-4 text-sm">
          <span className="rounded-md border border-hairline px-2 py-0.5 text-[13px] text-muted-foreground">
            Borrador
          </span>{" "}
          {restock.text}, fila {restock.row}. No cambia nada hasta que lo hagas tú.
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Link
          to="/pedidos"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Ver borrador
        </Link>
        <button
          type="button"
          onClick={() => dismissItem(itemKey(item))}
          className="text-[13px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          No es una contradicción
        </button>
      </div>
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

const today = () => new Date().toISOString().slice(0, 10);

function download(markdown: string) {
  const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `bolete-radiografia-${today()}.md`;
  a.click();
  URL.revokeObjectURL(url);
}
