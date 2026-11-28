import { createFileRoute, Link } from "@tanstack/react-router";
import { Citations, MissingTags } from "@/components/ledger/Citations";
import { useEffect, useState } from "react";
import { markJustOnboarded, useAppState, useLedger } from "@/lib/app-state";
import { SourceMap } from "@/components/SourceMap";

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
  const { justOnboarded } = useAppState();
  const { items: ledger, detecting, emptyMessage, fellBack } = useLedger();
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
          No pude revisar tus archivos esta vez. Te muestro datos de ejemplo.
        </p>
      )}
      <ol className="mt-10 flex flex-col gap-6">
        {ledger.map((item, i) => (
          <li
            key={item.id}
            className="animate-fade-up rounded-xl border border-hairline bg-surface p-6"
            style={{ animationDelay: `${0.2 + i * 0.5}s` }}
          >
            <p className="font-mono text-xs text-muted-foreground">
              {String(i + 1).padStart(2, "0")}
            </p>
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
        ))}
      </ol>
      <div className="mt-10 flex justify-end">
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
