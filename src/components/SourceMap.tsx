import { sourceNodes } from "@/data/onboarding";
import { useSources } from "@/lib/app-state";
import { connectedNodes } from "@/lib/design";

/** ADR-003 D8: read sources are solid, sources not uploaded are dashed and "Por conectar". */
export function SourceMap({ fast = false }: { fast?: boolean }) {
  const { chat, stock } = useSources();
  const read = connectedNodes({ chat, stock });
  const lineDelay = (i: number) => (fast ? 0.35 + i * 0.12 : 0.3 + i * 0.25);
  const nodeDelay = (i: number) => (fast ? 0.1 + i * 0.08 : 0.6 + i * 0.25);
  return (
    <>
      <ul className="flex flex-col gap-3 md:hidden" aria-label="Fuentes">
        {sourceNodes.map((n) => (
          <li
            key={n.name}
            className={`rounded-xl border bg-background p-3 ${read[n.name] ? "border-hairline" : "border-dashed border-muted-foreground/50"}`}
          >
            <NodeText
              name={n.name}
              source={n.source}
              owner={n.owner}
              read={Boolean(read[n.name])}
            />
          </li>
        ))}
      </ul>
      <div className="relative hidden h-[480px] rounded-xl border border-hairline bg-surface md:block">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          aria-hidden
        >
          {sourceNodes.map((n, i) => (
            <line
              key={n.name}
              x1="50"
              y1="50"
              x2={n.x}
              y2={n.y}
              pathLength={100}
              className={`animate-draw-line ${read[n.name] ? "stroke-primary/60" : "stroke-muted-foreground/40"}`}
              strokeWidth="0.3"
              strokeDasharray={read[n.name] ? undefined : "2 2"}
              style={{
                animationDelay: `${lineDelay(i)}s`,
                animationDuration: fast ? "0.5s" : undefined,
              }}
            />
          ))}
        </svg>
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: "50%", top: "50%" }}
        >
          <div className="animate-node-in flex size-24 items-center justify-center rounded-full bg-primary font-heading text-lg font-semibold text-primary-foreground shadow-sm">
            Bolete
          </div>
        </div>
        {sourceNodes.map((n, i) => (
          <div
            key={n.name}
            className="absolute w-48 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${n.x}%`, top: `${n.y}%` }}
          >
            <div
              className={`animate-node-in rounded-xl border bg-background p-3 ${read[n.name] ? "border-hairline" : "border-dashed border-muted-foreground/50"}`}
              style={{ animationDelay: `${nodeDelay(i)}s` }}
            >
              <NodeText
                name={n.name}
                source={n.source}
                owner={n.owner}
                read={Boolean(read[n.name])}
              />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function NodeText({
  name,
  source,
  owner,
  read,
}: {
  name: string;
  source: string;
  owner: string;
  read: boolean;
}) {
  return (
    <>
      <p className="font-heading text-sm font-semibold">{name}</p>
      <p className="mt-1 text-[13px] text-muted-foreground">{source}</p>
      <p className="text-[13px] text-muted-foreground">{owner}</p>
      <span
        className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[13px] ${read ? "bg-accent font-mono text-primary" : "border border-dashed border-muted-foreground/50 text-muted-foreground"}`}
      >
        {read ? "acceso: Operaciones" : "Por conectar"}
      </span>
    </>
  );
}
