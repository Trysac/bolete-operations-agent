import { createServerFn } from "@tanstack/react-start";
import { sheetsExportUrl } from "@/lib/paste-sheet";

const MAX_BYTES = 5_000_000;
const NOT_SHARED =
  "No pude abrir la planilla. En Google Sheets: Compartir, Cualquier persona con el enlace, Lector.";

/** Reads a Google Sheets tab once as CSV (R13). Only docs.google.com; 10 s; 5 MB. */
export const fetchSheetCsv = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    const link = (data as { link?: unknown } | null)?.link;
    if (typeof link !== "string" || link.length > 2000) throw new Error("Cuerpo inválido");
    return { link };
  })
  .handler(async ({ data }): Promise<{ ok: true; csv: string } | { ok: false; error: string }> => {
    const url = sheetsExportUrl(data.link);
    if (!url) return { ok: false, error: "Ese link no es de una planilla de Google Sheets." };
    const t0 = Date.now();
    try {
      const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10_000) });
      // A sheet not shared by link answers with a redirect to the Google sign-in page.
      if (res.status !== 200) return { ok: false, error: NOT_SHARED };
      const type = res.headers.get("content-type") ?? "";
      if (!type.includes("text/csv")) return { ok: false, error: NOT_SHARED };
      const csv = await res.text();
      if (csv.length > MAX_BYTES) return { ok: false, error: "La planilla pesa más de 5 MB." };
      console.log(
        JSON.stringify({ fn: "fetchSheetCsv", bytes: csv.length, latencyMs: Date.now() - t0 }),
      );
      return { ok: true, csv };
    } catch {
      return { ok: false, error: "Google Sheets no respondió a tiempo. Intenta de nuevo." };
    }
  });
