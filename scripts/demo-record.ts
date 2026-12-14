/**
 * Demo recordings for demo mode (`BOLETE_AI_MODE=demo`, the default without a key).
 *
 *   npx tsx scripts/demo-record.ts            recompute keys; keep the hand-authored answers
 *   npx tsx scripts/demo-record.ts --check    write nothing; exit 1 if a recording key is stale
 *   npx tsx scripts/demo-record.ts --live --max-usd 0.05
 *                                             replace answers with live ones (COSTS MONEY)
 *
 * Without --live no network is used and no key is read. With --live the key comes from the
 * GEMINI_API_KEY environment variable and is never printed. Tests never run --live.
 *
 * A recording is keyed by promptId and the sha-256 of the canonical JSON user payload, exactly
 * what the replay adapter computes. The request is built by running the real engine on the
 * seeded sample files, so the keys cannot drift from what the app sends.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  detectContradictions,
  findCandidates,
  llmResponseSchema,
  parseChatExport,
  parseSheetCsv,
  type ClassifyRequest,
} from "../src/engine";
import { contextText, retrieve } from "../src/lib/ask";
import { DEMO_QUESTIONS } from "../src/data/demo-questions";
import { createGeminiClient, DEFAULT_MODEL } from "../src/lib/model/gemini";
import { requestKey } from "../src/lib/model/key";
import { estimateUsd } from "../src/lib/pricing";
import type { Recording } from "../src/lib/model/types";

const root = process.cwd();
const args = process.argv.slice(2);
const live = args.includes("--live");
const check = args.includes("--check");
const capIdx = args.indexOf("--max-usd");
const cap = capIdx >= 0 ? Number(args[capIdx + 1]) : NaN;
if (live && !(cap > 0)) {
  console.error("Falta --max-usd <tope en USD> con --live.");
  process.exit(2);
}

const HAND = "hand-authored demo recording (no live model call)";
const chatText = readFileSync(join(root, "src/data/seed/andina-chat.txt"), "utf8");
const csvText = readFileSync(join(root, "src/data/seed/andina-stock.csv"), "utf8");
const prompt = (id: string) => readFileSync(join(root, "src/engine", `${id}.md`), "utf8");
const msgs = parseChatExport(chatText);
const rows = parseSheetCsv(csvText);

type Spec = {
  file: string;
  promptId: string;
  payload: unknown;
  system: string;
  user: string;
  note: string;
  text: string;
  validate: (text: string) => string | null;
};

// Classify: what runDetection sends for the sample files (header has precio, so v2, no aliases).
let captured: ClassifyRequest | undefined;
await detectContradictions(
  findCandidates(msgs, rows, { aliases: {} }),
  msgs,
  rows,
  {
    classify: async (req) => {
      captured = req;
      throw new Error("captured");
    },
  },
  { items: [] },
  { promptId: "contradiction-v2", promptHash: "" },
);
if (!captured) throw new Error("no se pudo armar la consulta de ejemplo");
const classifyReq = captured;
const pairIds = new Set(classifyReq.pairs.map((p) => `${p.messageId}|${p.rowNo}`));

const classifyText = JSON.stringify({
  contradictions: [
    {
      messageId: "m11",
      rowNo: 2,
      kind: "stock_short",
      summaryEs:
        "El chat confirma 40 cajas de aceite para Bodega Sur y la planilla tiene 12 en stock.",
      confidence: "verificado",
      missing: [],
      tier: "azul",
    },
    {
      messageId: "m13",
      rowNo: 3,
      kind: "date_conflict",
      summaryEs:
        "Minimarket Los Pinos pide el arroz antes del viernes y la planilla dice 2026-11-30.",
      confidence: "verificado",
      missing: [],
      tier: "azul",
    },
    {
      messageId: "m15",
      rowNo: 4,
      kind: "qty_mismatch",
      summaryEs: "El chat acordó 20 cajas de detergente con Tienda Rivera y el pedido dice 30.",
      confidence: "verificado",
      missing: [],
      tier: "azul",
    },
  ],
});

const askAnswers: Record<string, { answerEs: string; citations: object[] }> = {
  [DEMO_QUESTIONS[0]]: {
    answerEs:
      "Bodega Sur pidió 40 cajas de aceite vegetal 900ml: el chat las confirma para el viernes y la planilla tiene el pedido de 40, con 12 en stock.",
    citations: [{ lineNo: 11 }, { rowNo: 2 }],
  },
  [DEMO_QUESTIONS[1]]: {
    answerEs:
      "Con Tienda Rivera quedaron en 20 cajas de detergente en polvo, no las 30 que dice el pedido de la planilla.",
    citations: [{ lineNo: 15 }, { rowNo: 4 }],
  },
  [DEMO_QUESTIONS[2]]: {
    answerEs:
      "Julio, de Aceites del Valle, avisó que el aceite vegetal 900ml llega el jueves en la tarde, no antes.",
    citations: [{ lineNo: 7 }],
  },
};

const specs: Spec[] = [
  {
    file: "classify-andina-sample.json",
    promptId: classifyReq.promptId,
    payload: { pairs: classifyReq.pairs },
    system: prompt(classifyReq.promptId),
    user: JSON.stringify({ pairs: classifyReq.pairs }),
    note: "Clasifica los pares candidatos de los archivos de ejemplo (chat y planilla de Distribuidora Andina).",
    text: classifyText,
    validate: (t) => {
      const p = llmResponseSchema.safeParse(JSON.parse(t));
      if (!p.success) return "no cumple el esquema";
      const bad = p.data.contradictions.find((c) => !pairIds.has(`${c.messageId}|${c.rowNo}`));
      return bad ? `cita ${bad.messageId}|${bad.rowNo}, que no es un par candidato` : null;
    },
  },
  ...DEMO_QUESTIONS.map((question, i): Spec => {
    const ctx = retrieve(question, msgs, rows);
    const context = contextText(ctx);
    const lines = new Set(ctx.messages.map((m) => m.lineNo));
    const rowNos = new Set(ctx.rows.map((r) => r.rowNo));
    return {
      file: `ask-${i + 1}.json`,
      promptId: "ask-v1",
      payload: { question, context },
      system: prompt("ask-v1"),
      user: `${context}\n\nPregunta de Rosa: ${question}`,
      note: `Pregunta sugerida: ${question}`,
      text: JSON.stringify(askAnswers[question]),
      validate: (t) => {
        const a = JSON.parse(t) as { citations: { lineNo?: number; rowNo?: number }[] };
        const bad = a.citations.find((c) =>
          c.lineNo !== undefined ? !lines.has(c.lineNo) : !rowNos.has(c.rowNo ?? -1),
        );
        return bad ? `cita ${JSON.stringify(bad)} fuera del contexto enviado` : null;
      },
    };
  }),
];

let stale = false;
let spent = 0;
for (const s of specs) {
  const path = join(root, "src/data/demo-cassettes", s.file);
  const old = existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as Recording) : null;
  const key = (await requestKey(s.promptId, s.payload)).split("@")[1]!;
  let rec: Recording = {
    recordedBy: old?.recordedBy ?? HAND,
    promptId: s.promptId,
    key,
    note: s.note,
    text: old?.text ?? s.text,
    usage: old?.usage ?? { model: "demo-recording", tokensIn: 0, tokensOut: 0, latencyMs: 0 },
  };
  if (live) {
    const apiKey = process.env["GEMINI_API_KEY"];
    if (!apiKey) {
      console.error("Falta GEMINI_API_KEY en el entorno.");
      process.exit(2);
    }
    const model = process.env["GEMINI_MODEL"] || DEFAULT_MODEL;
    const est = estimateUsd(model, Math.ceil((s.system.length + s.user.length) / 4), 1500) ?? 0;
    if (spent + est > cap) {
      console.error(
        `Tope de ${cap} USD: me detengo antes de ${s.file} (gastado ${spent.toFixed(4)}).`,
      );
      process.exit(3);
    }
    const res = await createGeminiClient({ apiKey, model }).generate(s);
    spent += estimateUsd(model, res.usage.tokensIn, res.usage.tokensOut) ?? est;
    rec = {
      ...rec,
      recordedBy: `scripts/demo-record.ts --live, ${new Date().toISOString().slice(0, 10)}`,
      text: res.text,
      usage: res.usage,
    };
  }
  const problem = s.validate(rec.text);
  if (problem) {
    console.error(`${s.file}: ${problem}`);
    process.exit(1);
  }
  const same = old?.key === key;
  if (!same) stale = true;
  console.log(`${s.file}: ${s.promptId}@${key.slice(0, 12)}… ${same ? "ok" : "clave nueva"}`);
  if (!check) writeFileSync(path, JSON.stringify(rec, null, 2) + "\n");
}
if (check && stale) {
  console.error("Hay grabaciones con la clave desactualizada. Corre scripts/demo-record.ts.");
  process.exit(1);
}
