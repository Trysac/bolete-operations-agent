import { createFileRoute, Link } from "@tanstack/react-router";
import { Citations, MissingTags } from "@/components/ledger/Citations";
import { useEffect, useState } from "react";
import { markJustOnboarded, useAppState, useLedger } from "@/lib/app-state";
import { SourceMap } from "@/components/SourceMap";
import { buildReport, fallbackText } from "@/lib/report";
import { plural } from "@/lib/read-files";
import type { Contradiction } from "@/data/ledger";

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
  const { justOnboarded, ledger: result } = useAppState();
  const { items: ledger, more, run, detecting, emptyMessage, fellBack } = useLedger();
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
      {run && (
        <details className="mt-10 rounded-xl border border-hairline bg-surface px-6 py-4 text-sm">
          <summary className="cursor-pointer font-medium">Cómo lo revisé</summary>
          <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-muted-foreground">
            <dt>Leí</dt>
            <dd>
              {plural(run.messages, "mensaje", "mensajes")} y {plural(run.rows, "fila", "filas")},
              en tu navegador
            </dd>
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
            <dt>Instrucciones</dt>
            <dd className="font-mono text-xs">
              {run.promptId} · {run.promptHash.slice(0, 12)}
            </dd>
          </dl>
        </details>
      )}
      <div className="mt-10 flex items-center justify-end gap-4">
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
      <div className="mt-5">
        <Citations item={item} />
      </div>
      {item.missing.length > 0 && (
        <div className="mt-4">
          <MissingTags missing={item.missing} />
        </div>
      )}
    </li>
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
