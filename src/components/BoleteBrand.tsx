/** Original mushroom-cap mark in moss (ADR-003 D1). Not the Mycelium logo. */
export function BoleteMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} text-primary`}
      aria-hidden
      fill="currentColor"
    >
      <path d="M2.5 11.5C2.5 6.3 6.7 3 12 3s9.5 3.3 9.5 8.5c0 .6-.4 1-1 1h-17c-.6 0-1-.4-1-1Z" />
      <path d="M9.2 14.5h5.6c.5 0 .8.4.7.9l-.7 4.1c-.1.9-.9 1.5-1.8 1.5h-1.6c-.9 0-1.7-.6-1.8-1.5l-.7-4.1c-.1-.5.2-.9.7-.9Z" />
    </svg>
  );
}

export function BoleteWordmark() {
  return (
    <span className="flex items-center gap-2">
      <BoleteMark />
      <span className="font-heading text-lg font-semibold tracking-tight">Bolete</span>
      <span className="text-sm text-muted-foreground">en Mycelium AI</span>
    </span>
  );
}
