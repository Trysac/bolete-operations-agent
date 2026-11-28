import { useMemo, useState } from "react";
import type { Contradiction } from "@/data/ledger";
import { useSources } from "@/lib/app-state";
import { alsoSeen } from "@/lib/also-seen";
import { buildDigest } from "@/lib/digest";
import { useToday } from "@/lib/use-today";
import { waLink } from "@/lib/whatsapp";

/** R31: show the summary first; Bolete only opens WhatsApp, Rosa presses send. */
export function DigestButton({ items, live }: { items: Contradiction[]; live: boolean }) {
  const { chat, stock } = useSources();
  const today = useToday(live);
  const [open, setOpen] = useState(false);
  const text = useMemo(() => {
    const s = alsoSeen(chat, stock, today);
    const d = today;
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return buildDigest({
      items,
      promises: s.promises.length,
      overdue: s.overdue.length,
      oversold: s.oversold.length,
      date: iso,
    });
  }, [chat, stock, today, items]);
  return (
    <div className="w-full">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="rounded-lg border border-hairline bg-background px-5 py-2.5 text-sm font-medium hover:bg-accent"
      >
        Resumen del día por WhatsApp
      </button>
      {open && (
        <div className="mt-4 rounded-xl border border-hairline bg-surface p-5">
          <p className="text-sm text-muted-foreground">
            Así saldría el mensaje. Léelo antes de enviarlo: Bolete solo abre WhatsApp y tú
            presionas enviar.
          </p>
          <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-background p-4 font-sans text-sm">
            {text}
          </pre>
          <p className="mt-2 text-[13px] text-muted-foreground">
            {text.length} de 1.000 caracteres
          </p>
          <a
            href={waLink(text)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Abrir en WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
