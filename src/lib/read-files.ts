import { parseChatExport, parseSheetCsv } from "@/engine";

/** What the upload step shows once a file is read in the browser. */
export type FileCheck = { ok: true; text: string; summary: string } | { ok: false; error: string };

/** "1 producto", "3 productos". */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const SHEET_MAX_BYTES = 5_000_000;
const CHAT_MAX_BYTES = 20_000_000;

const dayMonth = (iso: string) => {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[2]}/${m[1]}` : iso;
};

/**
 * Minimal reader for the .zip WhatsApp builds for "Exportar chat". It finds the first .txt entry
 * and inflates it with the browser's DecompressionStream. No dependency, no upload.
 */
export async function textFromZip(buf: ArrayBuffer): Promise<string> {
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  // End of central directory: signature 0x06054b50, searched from the end.
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("zip_invalid");
  const entries = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder("utf-8");
  for (let n = 0; n < entries; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new Error("zip_invalid");
    const method = view.getUint16(p + 10, true);
    const compressed = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
    if (!name.toLowerCase().endsWith(".txt") || name.includes("__MACOSX")) continue;
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = bytes.subarray(start, start + compressed);
    if (method === 0) return decoder.decode(data);
    if (method !== 8) throw new Error("zip_method");
    const source = new ReadableStream<BufferSource>({
      start(c) {
        c.enqueue(data);
        c.close();
      },
    });
    const stream = source.pipeThrough(new DecompressionStream("deflate-raw"));
    return await new Response(stream).text();
  }
  throw new Error("zip_no_txt");
}

export function checkChatText(text: string): FileCheck {
  try {
    const msgs = parseChatExport(text);
    const said = msgs.filter((m) => m.kind === "text");
    if (said.length === 0) return { ok: false, error: "El chat no tiene mensajes de texto." };
    const authors = new Set(said.map((m) => m.author)).size;
    const first = dayMonth(msgs[0]!.ts);
    const last = dayMonth(msgs[msgs.length - 1]!.ts);
    const range = first === last ? first : `${first} al ${last}`;
    return {
      ok: true,
      text,
      summary: `${plural(said.length, "mensaje", "mensajes")} de ${plural(authors, "persona", "personas")}, ${range}`,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "No pude leer el chat." };
  }
}

export function checkSheetText(text: string): FileCheck {
  try {
    const rows = parseSheetCsv(text);
    if (rows.length === 0) return { ok: false, error: "La planilla no tiene filas de datos." };
    const withOrders = rows.filter((r) => r.client || r.ordered !== undefined).length;
    return {
      ok: true,
      text,
      summary: `${plural(rows.length, "producto", "productos")}, ${withOrders} con pedido de cliente`,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "No pude leer la planilla." };
  }
}

export async function readChatFile(file: File): Promise<FileCheck> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith(".txt") && !lower.endsWith(".zip")) {
    return {
      ok: false,
      error:
        "No reconozco este formato. Acepto el chat exportado de WhatsApp (Android o iPhone, en español) como .txt o .zip.",
    };
  }
  if (file.size > CHAT_MAX_BYTES) return { ok: false, error: "El archivo pesa más de 20 MB." };
  if (lower.endsWith(".txt")) return checkChatText(await file.text());
  try {
    return checkChatText(await textFromZip(await file.arrayBuffer()));
  } catch {
    return {
      ok: false,
      error:
        "No encontré el chat dentro del .zip. Exporta el chat sin archivos y vuelve a subirlo.",
    };
  }
}

export async function readSheetFile(file: File): Promise<FileCheck> {
  if (!file.name.toLowerCase().endsWith(".csv")) {
    return {
      ok: false,
      error:
        "No reconozco este formato. Acepto la planilla de stock como .csv (separada por comas o punto y coma).",
    };
  }
  if (file.size > SHEET_MAX_BYTES) return { ok: false, error: "El archivo pesa más de 5 MB." };
  return checkSheetText(await file.text());
}
