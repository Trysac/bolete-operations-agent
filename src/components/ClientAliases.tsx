import { useMemo, useState } from "react";
import { parseSheetCsv } from "@/engine";
import { addAlias, removeAlias, useAppState, useSources } from "@/lib/app-state";
import { runReview } from "@/lib/review";

/** R26: nicknames Rosa's team uses for clients ("Sur" = "Bodega Sur"), editable and kept. */
export function ClientAliases() {
  const { aliases, sources, ledger } = useAppState();
  const { stock } = useSources();
  const clients = useMemo(() => {
    try {
      const names = parseSheetCsv(stock).map((r) => r.client?.trim() ?? "");
      return [...new Set(names.filter(Boolean))].sort();
    } catch {
      return [];
    }
  }, [stock]);
  const [alias, setAlias] = useState("");
  const [client, setClient] = useState("");
  const [changed, setChanged] = useState(false);
  const list = Object.entries(aliases);
  if (clients.length === 0) return null;

  const save = () => {
    if (!alias.trim() || !client) return;
    addAlias(alias, client);
    setAlias("");
    setChanged(true);
  };
  const again = () => {
    if (!sources) return;
    setChanged(false);
    const keep = ledger?.source === "live" ? ledger.run?.media : undefined;
    void runReview(sources.chat, sources.stock, [], keep, sources);
  };

  return (
    <section className="mt-10" aria-labelledby="client-aliases">
      <h2 id="client-aliases" className="font-heading text-lg font-semibold">
        Apodos de clientes
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Si en el chat le dicen &quot;Sur&quot; a Bodega Sur, dímelo y uno esos mensajes con su fila.
        También uno los mensajes que escribe el propio cliente.
      </p>
      {list.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2 text-sm">
          {list.map(([a, c]) => (
            <li key={a} className="flex items-baseline justify-between gap-4">
              <span>
                <span className="font-medium">{a}</span> es {c}
              </span>
              <button
                type="button"
                onClick={() => {
                  removeAlias(a);
                  setChanged(true);
                }}
                className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="sr-only" htmlFor="alias-name">
          Apodo
        </label>
        <input
          id="alias-name"
          value={alias}
          onChange={(e) => setAlias(e.target.value)}
          placeholder="Apodo, por ejemplo Sur"
          className="min-w-40 flex-1 rounded-lg border border-hairline bg-background px-3 py-2 text-sm"
        />
        <label className="sr-only" htmlFor="alias-client">
          Cliente de la planilla
        </label>
        <select
          id="alias-client"
          value={client}
          onChange={(e) => setClient(e.target.value)}
          className="rounded-lg border border-hairline bg-background px-3 py-2 text-sm"
        >
          <option value="">Cliente de la planilla</option>
          {clients.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={!alias.trim() || !client}
          className="rounded-lg border border-hairline bg-background px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-60"
        >
          Guardar apodo
        </button>
      </form>
      {changed && sources && (
        <button
          type="button"
          onClick={again}
          className="mt-3 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Revisar de nuevo con estos apodos
        </button>
      )}
    </section>
  );
}
