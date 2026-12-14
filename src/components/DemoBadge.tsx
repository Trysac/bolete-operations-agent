export const DEMO_BADGE_TEXT = "IA en modo demo: respuestas grabadas, sin llamada al modelo";

/** Shown wherever an answer or the server itself is in demo mode. */
export function DemoBadge({ className = "" }: { className?: string }) {
  return (
    <span
      data-testid="demo-badge"
      className={`inline-block rounded-full border border-primary px-3 py-1 text-xs font-medium text-primary ${className}`}
    >
      {DEMO_BADGE_TEXT}
    </span>
  );
}
