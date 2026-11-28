import { sourceNodes } from "@/data/onboarding";

export function SourceMap({ fast = false }: { fast?: boolean }) {
  const lineDelay = (i: number) => (fast ? 0.35 + i * 0.12 : 0.3 + i * 0.25);
  const nodeDelay = (i: number) => (fast ? 0.1 + i * 0.08 : 0.6 + i * 0.25);
  return (
    <div className="relative h-[480px] rounded-xl border border-hairline bg-surface">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        {sourceNodes.map((n, i) => (
          <line
            key={n.name}
            x1="50"
            y1="50"
            x2={n.x}
            y2={n.y}
            pathLength={100}
            className="animate-draw-line stroke-primary/50"
            strokeWidth="0.3"
            style={{ animationDelay: `${lineDelay(i)}s`, animationDuration: fast ? "0.5s" : undefined }}
          />
        ))}
      </svg>
      <div
        className="animate-node-in absolute flex size-24 items-center justify-center rounded-full bg-primary font-heading text-lg font-semibold text-primary-foreground shadow-sm"
        style={{ left: "50%", top: "50%" }}
      >
        Bolete
      </div>
      {sourceNodes.map((n, i) => (
        <div
          key={n.name}
          className="animate-node-in absolute w-48 rounded-xl border border-hairline bg-background p-3"
          style={{ left: `${n.x}%`, top: `${n.y}%`, animationDelay: `${nodeDelay(i)}s` }}
        >
          <p className="font-heading text-sm font-semibold">{n.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">{n.source}</p>
          <p className="text-xs text-muted-foreground">{n.owner}</p>
          <span className="mt-2 inline-block rounded-full bg-accent px-2 py-0.5 font-mono text-[10px] text-primary">
            acceso: Operaciones
          </span>
        </div>
      ))}
    </div>
  );
}
