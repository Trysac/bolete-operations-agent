import { createFileRoute } from "@tanstack/react-router";
import { SourceMap } from "@/components/SourceMap";
import { useAppState } from "@/lib/app-state";

export const Route = createFileRoute("/_shell/fuentes")({
  head: () => ({
    meta: [
      { title: "Fuentes · Bolete" },
      { name: "description", content: "Los sistemas y documentos que Bolete lee para responder." },
      { property: "og:title", content: "Fuentes · Bolete" },
      {
        property: "og:description",
        content: "Los sistemas y documentos que Bolete lee para responder.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Fuentes,
});

function Fuentes() {
  const { files } = useAppState();
  const rows = [
    { kind: "Chat de WhatsApp", name: files.chat, summary: files.chatSummary },
    { kind: "Planilla de stock", name: files.stock, summary: files.stockSummary },
  ];
  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 md:px-10 py-8 md:py-14">
      <div>
        <p className="text-sm text-muted-foreground">Fuentes</p>
      </div>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">Lo que Bolete lee</h1>
      <div className="mt-10">
        <SourceMap />
      </div>
      <h2 className="mt-12 font-heading text-lg font-semibold">Archivos cargados</h2>
      <ul className="mt-4 overflow-hidden rounded-xl border border-hairline bg-surface">
        {rows.map((r) => (
          <li
            key={r.kind}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-hairline px-6 py-4 last:border-0"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium">{r.kind}</p>
              <p className="truncate font-mono text-xs text-muted-foreground">
                {r.name || "Sin archivo"}
              </p>
              {r.summary && <p className="mt-1 text-xs text-muted-foreground">{r.summary}</p>}
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs ${r.name ? "bg-accent text-primary" : "bg-muted text-muted-foreground"}`}
            >
              {r.name ? "Leído · acceso: Operaciones" : "Pendiente de carga"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
