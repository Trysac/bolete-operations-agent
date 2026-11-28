/**
 * Live re-recording of the eval cassettes (R32). COSTS MONEY: it calls the model once per case.
 *
 *   npx tsx scripts/eval-record.ts --dry                 estimate only, no network, no key
 *   npx tsx scripts/eval-record.ts --max-usd 0.10        record; stops before passing the cap
 *
 * The key is read from the GEMINI_API_KEY environment variable and is never printed.
 * Tests never run this; they replay evals/cassettes only.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { findCandidates, parseChatExport, parseSheetCsv } from "../src/engine";
import { estimateUsd } from "../src/lib/pricing";

const root = join(process.cwd());
const args = process.argv.slice(2);
const dry = args.includes("--dry");
const capIdx = args.indexOf("--max-usd");
const cap = capIdx >= 0 ? Number(args[capIdx + 1]) : NaN;
const MODEL = process.env["GEMINI_MODEL"] || "gemini-3.8-flash";

if (!dry && !(cap > 0)) {
  console.error("Falta --max-usd <tope en USD> (o usa --dry para solo estimar).");
  process.exit(2);
}

const header = (sheet: string) => (sheet.split(/\r?\n/)[0] ?? "").toLowerCase();
const promptIdFor = (sheet: string) =>
  /precio|price|direcci/.test(header(sheet)) ? "contradiction-v2" : "contradiction-v1";
const promptText = (id: string) => readFileSync(join(root, "src", "engine", `${id}.md`), "utf8");

type Case = { id: string; chat: string; sheet: string };
const cases: Case[] = readdirSync(join(root, "evals", "cases"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(join(root, "evals", "cases", f), "utf8")) as Case);

let spent = 0;
for (const c of cases) {
  const promptId = promptIdFor(c.sheet);
  const pairs = findCandidates(parseChatExport(c.chat), parseSheetCsv(c.sheet));
  const body = JSON.stringify({ pairs });
  // Rough upper bound: 4 characters per token in, 1,500 tokens out (thinking included).
  const estIn = Math.ceil((promptText(promptId).length + body.length) / 4);
  const est = estimateUsd(MODEL, estIn, 1500) ?? 0;
  if (dry) {
    console.log(`${c.id}@${promptId}: ${pairs.length} pares, ~${est.toFixed(4)} USD`);
    spent += est;
    continue;
  }
  if (pairs.length === 0) {
    // Nothing to ask: the pipeline never calls the model, so the cassette is an empty answer.
    writeCassette(c.id, promptId, '{"contradictions":[]}', 0, 0, 0);
    continue;
  }
  if (spent + est > cap) {
    console.error(`Tope de ${cap} USD: me detengo antes de ${c.id} (gastado ${spent.toFixed(4)}).`);
    process.exit(3);
  }
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    console.error("Falta GEMINI_API_KEY en el entorno.");
    process.exit(2);
  }
  const t0 = Date.now();
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: promptText(promptId) }] },
        contents: [{ role: "user", parts: [{ text: body }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          thinkingConfig: { thinkingLevel: "low" },
        },
      }),
      signal: AbortSignal.timeout(28_000),
    },
  );
  if (!res.ok) {
    console.error(`${c.id}: http ${res.status}`);
    process.exit(4);
  }
  const j = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      thoughtsTokenCount?: number;
    };
  };
  const text = j.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== "string") {
    console.error(`${c.id}: respuesta sin texto`);
    process.exit(4);
  }
  const tin = Number(j.usageMetadata?.promptTokenCount ?? 0);
  const tout =
    Number(j.usageMetadata?.candidatesTokenCount ?? 0) +
    Number(j.usageMetadata?.thoughtsTokenCount ?? 0);
  spent += estimateUsd(MODEL, tin, tout) ?? est;
  writeCassette(c.id, promptId, text, tin, tout, Date.now() - t0);
  console.log(`${c.id}@${promptId} grabado (${spent.toFixed(4)} USD acumulado)`);
}
if (dry) console.log(`Total estimado: ${spent.toFixed(4)} USD`);

function writeCassette(
  id: string,
  promptId: string,
  text: string,
  tin: number,
  tout: number,
  ms: number,
) {
  writeFileSync(
    join(root, "evals", "cassettes", `${id}@${promptId}.json`),
    JSON.stringify(
      {
        recordedBy: `scripts/eval-record.ts, ${new Date().toISOString().slice(0, 10)}`,
        text,
        usage: { model: MODEL, tokensIn: tin, tokensOut: tout, latencyMs: ms },
      },
      null,
      2,
    ) + "\n",
  );
}
