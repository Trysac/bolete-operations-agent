import type { Contradiction, SheetRow } from "@/data/ledger";
import { chatLabel } from "@/lib/to-ui";
import { formatDay } from "@/lib/dates";

function Highlight({ text, value }: { text: string; value: string }) {
  const i = value ? text.indexOf(value) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-signal px-0.5 text-foreground">{value}</mark>
      {text.slice(i + value.length)}
    </>
  );
}

const columns: (keyof SheetRow)[] = [
  "sku",
  "producto",
  "stock",
  "cliente",
  "pedido",
  "fecha_entrega",
];

export function Citations({ item }: { item: Contradiction }) {
  return (
    <div className="grid grid-cols-1 gap-4 font-mono text-xs md:grid-cols-2">
      <div className="rounded-lg border border-hairline bg-background p-4">
        <p className="text-muted-foreground">
          {chatLabel(item.chat)} · {item.chat.author} · {item.chat.timestamp}
        </p>
        <p className="mt-3 leading-relaxed">
          “<Highlight text={item.chat.quote} value={item.conflict.chat} />”
        </p>
      </div>
      <div className="rounded-lg border border-hairline bg-background p-4">
        <p className="text-muted-foreground">Planilla · fila {item.sheet.row}</p>
        <table className="mt-3 w-full border-collapse text-left">
          <tbody>
            {[
              ...columns,
              ...(["precio", "direccion"] as const).filter(
                (c) => item.sheet[c] !== undefined || c === item.conflict.sheetField,
              ),
            ].map((c) => (
              <tr key={c} className="border-b border-hairline last:border-0">
                <th className="py-1 pr-3 font-normal text-muted-foreground">{c}</th>
                <td className="py-1">
                  {c === item.conflict.sheetField ? (
                    <mark className="rounded-sm bg-signal px-0.5 text-foreground">
                      {cell(c, item)}
                    </mark>
                  ) : (
                    cell(c, item)
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MissingTags({ missing }: { missing: string[] }) {
  if (missing.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {missing.map((m) => (
        <span
          key={m}
          className="rounded-md border border-hairline bg-muted px-2 py-1 font-mono text-xs text-muted-foreground"
        >
          [FALTA: {m}]
        </span>
      ))}
    </div>
  );
}

export { SourceLabel } from "@/components/SourceLabel";

const cell = (c: keyof SheetRow, item: Contradiction) => {
  const v = String(item.sheet[c] ?? "");
  return c === "fecha_entrega" && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v) ? formatDay(v) : v;
};
