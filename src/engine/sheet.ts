import type { SheetRow } from "./types";

export class SheetFormatError extends Error {
  constructor(public missing: string[]) {
    super(
      `Faltan columnas en la planilla: ${missing.join(", ")}. Se aceptan sku/código, producto/product y stock/existencias.`,
    );
    this.name = "SheetFormatError";
  }
}

const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, "_");

const ALIASES: Record<string, string[]> = {
  sku: ["sku", "codigo"],
  product: ["producto", "product"],
  stock: ["stock", "existencias"],
  client: ["cliente", "client"],
  ordered: ["pedido", "cantidad", "ordered", "quantity"],
  promisedDate: ["fecha_entrega", "fecha_de_entrega", "delivery_date"],
};

/** Splits CSV text into records; a blank line is an empty record. */
export function splitRecords(text: string, delim: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  let any = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i] as string;
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += c;
    } else if (c === '"') {
      q = true;
      any = true;
    } else if (c === delim) {
      row.push(cur);
      cur = "";
      any = true;
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      row.push(cur);
      out.push(any || cur !== "" || row.length > 1 ? row : []);
      row = [];
      cur = "";
      any = false;
    } else {
      cur += c;
      any = true;
    }
  }
  if (cur !== "" || row.length > 0) {
    row.push(cur);
    out.push(row);
  }
  return out;
}

function num(s: string): number | undefined {
  const v = s.replace(/\s/g, "").replace(",", ".");
  if (v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/** `;` when the header line has more semicolons than commas, else `,`. */
export function sheetDelimiter(text: string): ";" | "," {
  const firstLine = text.replace(/^﻿/, "").split(/\r?\n/)[0] ?? "";
  return (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
}

export function parseSheetCsv(text: string): SheetRow[] {
  const delim = sheetDelimiter(text);
  const records = splitRecords(text, delim);
  const header = records[0] ?? [];
  const idx: Record<string, number> = {};
  header.forEach((h, i) => {
    const n = norm(h);
    for (const [key, names] of Object.entries(ALIASES)) {
      if (idx[key] === undefined && names.includes(n)) idx[key] = i;
    }
  });
  const missing: string[] = [];
  if (idx["sku"] === undefined && idx["product"] === undefined) missing.push("sku o producto");
  if (idx["stock"] === undefined) missing.push("stock");
  if (missing.length) throw new SheetFormatError(missing);

  const get = (r: string[], k: string) =>
    idx[k] === undefined ? "" : (r[idx[k] as number] ?? "").trim();
  const rows: SheetRow[] = [];
  records.forEach((r, i) => {
    if (i === 0 || r.every((c) => c.trim() === "")) return;
    const stock = num(get(r, "stock"));
    if (stock === undefined) return;
    const raw: Record<string, string> = {};
    header.forEach((h, j) => (raw[h.trim()] = (r[j] ?? "").trim()));
    const row: SheetRow = {
      rowNo: i + 1,
      sku: get(r, "sku"),
      product: get(r, "product"),
      stock,
      raw,
    };
    const client = get(r, "client");
    if (client) row.client = client;
    const ordered = num(get(r, "ordered"));
    if (ordered !== undefined) row.ordered = ordered;
    const d = get(r, "promisedDate");
    if (d) row.promisedDate = d;
    rows.push(row);
  });
  return rows;
}
