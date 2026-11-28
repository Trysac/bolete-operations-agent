import { createFileRoute } from "@tanstack/react-router";
import { useAppState } from "@/lib/app-state";
import { formatDay } from "@/lib/dates";
import { formatSoles } from "@/lib/money";
import { plural } from "@/lib/read-files";
import { newestFirst, sampleReviews, trend } from "@/lib/review-history";
import { REFERENCE_DATE } from "@/lib/rule-status";

export const Route = createFileRoute("/_shell/historial")({
  head: () => ({
    meta: [
      { title: "Historial · Bolete" },
      {
        name: "description",
        content: "Tus revisiones anteriores y cómo cambia lo que está en riesgo.",
      },
      { property: "og:title", content: "Historial · Bolete" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Historial,
});

/** Line of S/ at risk over the reviews; needs two points to say anything. */
function Trend({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const w = 240;
  const h = 48;
  const max = Math.max(...values, 1);
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * w},${h - 4 - (v / max) * (h - 8)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="mt-6 h-12 w-60 text-primary"
      role="img"
      aria-label={`Tendencia de S/ en riesgo: de ${formatSoles(values[0]!)} a ${formatSoles(values.at(-1)!)}`}
    >
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function Historial() {
  const { reviews: saved, usingSampleData } = useAppState();
  const sample = saved.length === 0 && usingSampleData;
  const reviews = sample ? sampleReviews(REFERENCE_DATE) : saved;
  const list = newestFirst(reviews);
  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 md:px-10 py-8 md:py-14">
      <p className="text-sm text-muted-foreground">Historial</p>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">
        ¿Cómo cambió lo que está en riesgo?
      </h1>
      {list.length === 0 ? (
        <p className="mt-10 text-muted-foreground">
          Aún no hay revisiones guardadas. Revisa tus archivos y aparecerán aquí.
        </p>
      ) : (
        <>
          {sample && (
            <p className="mt-4 text-sm text-muted-foreground">
              Datos de ejemplo. Cuando revises tus archivos, tus revisiones reemplazan estas.
            </p>
          )}
          <Trend values={trend(reviews)} />
          <ul className="mt-8 flex flex-col gap-3">
            {list.map((r) => (
              <li
                key={r.at}
                className="flex flex-wrap items-baseline justify-between gap-3 rounded-xl border border-hairline bg-surface px-5 py-4"
              >
                <span className="font-medium">{formatDay(r.at.slice(0, 10))}</span>
                <span className="text-sm text-muted-foreground">
                  {plural(r.items, "contradicción", "contradicciones")} ·{" "}
                  {r.atRisk === null ? "sin precio" : `${formatSoles(r.atRisk)} en riesgo`} ·{" "}
                  {r.source}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
