import { createFileRoute, Link } from "@tanstack/react-router";
import { ledger } from "@/data/ledger";
import { Citations, MissingTags, SourceLabel } from "@/components/ledger/Citations";
import { useAppState } from "@/lib/app-state";

export const Route = createFileRoute("/_shell/radiografia")({
  head: () => ({
    meta: [
      { title: "Radiografía del día uno · Bolete" },
      { name: "description", content: "Las contradicciones que Bolete encontró en tus datos al conectarse." },
      { property: "og:title", content: "Radiografía del día uno · Bolete" },
      { property: "og:description", content: "Las contradicciones que Bolete encontró en tus datos al conectarse." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Radiografia,
});

function Radiografia() {
  const { usingSampleData } = useAppState();
  return (
    <section className="mx-auto max-w-5xl px-10 py-14">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Radiografía del día uno</p>
        <SourceLabel sample={usingSampleData} />
      </div>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">
        Antes de que preguntes, encontré 3 contradicciones en tus datos
      </h1>
      <ol className="mt-10 flex flex-col gap-6">
        {ledger.map((item, i) => (
          <li
            key={item.id}
            className="animate-fade-up rounded-xl border border-hairline bg-surface p-6"
            style={{ animationDelay: `${0.2 + i * 0.5}s` }}
          >
            <p className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</p>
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
