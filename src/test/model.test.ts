import { afterEach, describe, expect, it, vi } from "vitest";
import { hashPrompt } from "@/engine";
import askPrompt from "@/engine/ask-v1.md?raw";
import seedChat from "@/data/seed/andina-chat.txt?raw";
import seedStock from "@/data/seed/andina-stock.csv?raw";
import { demoRecordings } from "@/data/demo-cassettes";
import { DEMO_QUESTIONS } from "@/data/demo-questions";
import { askBoleteLocal, NO_RECORDING, NOT_FOUND } from "@/lib/ask";
import { runDetection } from "@/lib/detection";
import {
  canonicalJson,
  createGeminiClient,
  createModelClient,
  createReplayClient,
  NoRecordingError,
  requestKey,
  resolveMode,
  type Recording,
} from "@/lib/model";
import { handleAsk, handleClassify } from "@/lib/model/handlers";
import { fallbackText } from "@/lib/report";

// Fictional data only (Distribuidora Andina). Nothing here touches the network.
const fetchSpy = vi.fn(() => Promise.reject(new Error("network is off in tests")));
vi.stubGlobal("fetch", fetchSpy);
afterEach(() => fetchSpy.mockClear());

const DEMO = { BOLETE_AI_MODE: "demo" } as const;
const usage = { model: "t", tokensIn: 1, tokensOut: 2, latencyMs: 3 };

describe("resolveMode", () => {
  it("defaults to demo without a key and to live with one", () => {
    expect(resolveMode({})).toBe("demo");
    expect(resolveMode({ GEMINI_API_KEY: "" })).toBe("demo");
    expect(resolveMode({ GEMINI_API_KEY: "k" })).toBe("live");
  });
  it("lets BOLETE_AI_MODE win, ignoring case and spaces", () => {
    expect(resolveMode({ BOLETE_AI_MODE: "demo", GEMINI_API_KEY: "k" })).toBe("demo");
    expect(resolveMode({ BOLETE_AI_MODE: " LIVE " })).toBe("live");
  });
  it("ignores an unknown value and uses the default", () => {
    expect(resolveMode({ BOLETE_AI_MODE: "maybe" })).toBe("demo");
    expect(resolveMode({ BOLETE_AI_MODE: "maybe", GEMINI_API_KEY: "k" })).toBe("live");
  });
});

describe("request key", () => {
  it("does not depend on object key order", async () => {
    expect(canonicalJson({ b: 1, a: { d: [1, { z: 1, y: 2 }], c: undefined } })).toBe(
      '{"a":{"d":[1,{"y":2,"z":1}]},"b":1}',
    );
    expect(await requestKey("p", { a: 1, b: 2 })).toBe(await requestKey("p", { b: 2, a: 1 }));
  });
  it("changes with the prompt id and with the payload", async () => {
    const k = await requestKey("p", { a: 1 });
    expect(k).toMatch(/^p@[0-9a-f]{64}$/);
    expect(await requestKey("q", { a: 1 })).not.toBe(k);
    expect(await requestKey("p", { a: 2 })).not.toBe(k);
  });
});

describe("replay adapter", () => {
  const payload = { question: "hola", context: "x" };
  it("returns the recording for the same prompt id and payload", async () => {
    const rec: Recording = {
      recordedBy: "test",
      promptId: "ask-v1",
      key: (await requestKey("ask-v1", payload)).split("@")[1]!,
      text: '{"answerEs":"ok","citations":[]}',
      usage,
    };
    const client = createReplayClient([rec]);
    expect(client.mode).toBe("demo");
    const res = await client.generate({ promptId: "ask-v1", system: "", user: "", payload });
    expect(res).toEqual({ text: rec.text, usage });
  });
  it("throws no_recording for another payload or prompt id", async () => {
    const client = createReplayClient(demoRecordings);
    for (const req of [
      { promptId: "ask-v1", payload: { question: "otra", context: "x" } },
      { promptId: "contradiction-v2", payload: payload },
    ]) {
      const err = await client.generate({ system: "", user: "", ...req }).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(NoRecordingError);
      expect((err as Error).message).toBe("no_recording");
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("bundles hand-authored recordings and says so", () => {
    expect(demoRecordings).toHaveLength(4);
    for (const r of demoRecordings)
      expect(r.recordedBy).toBe("hand-authored demo recording (no live model call)");
  });
});

describe("createModelClient", () => {
  it("is the replay adapter in demo mode, even with a key", () => {
    expect(createModelClient({ ...DEMO, GEMINI_API_KEY: "k" }, []).mode).toBe("demo");
  });
  it("fails with missing_key in live mode without a key (no silent downgrade)", () => {
    expect(() => createModelClient({ BOLETE_AI_MODE: "live" }, [])).toThrow("missing_key");
  });
  it("gemini adapter sends the key in a header and maps usage with thinking tokens", async () => {
    const fake = vi.fn(async (_url: unknown, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>)["x-goog-api-key"]).toBe("k");
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: "{}" }] } }],
          usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 4, thoughtsTokenCount: 6 },
        }),
      );
    });
    const client = createGeminiClient({ apiKey: "k", fetchImpl: fake as unknown as typeof fetch });
    const res = await client.generate({ promptId: "p", system: "s", user: "u", payload: {} });
    expect(client.mode).toBe("live");
    expect(res.text).toBe("{}");
    expect(res.usage).toMatchObject({ model: "gemini-3.8-flash", tokensIn: 10, tokensOut: 10 });
    expect(String(fake.mock.calls[0]![0])).toContain("generateContent");
  });
  it("gemini adapter maps a bad status to http_<status>", async () => {
    const client = createGeminiClient({
      apiKey: "k",
      fetchImpl: (async () => new Response("no", { status: 429 })) as typeof fetch,
    });
    await expect(
      client.generate({ promptId: "p", system: "", user: "", payload: {} }),
    ).rejects.toThrow("http_429");
  });
});

describe("classify handler", () => {
  const classify = (req: Parameters<typeof handleClassify>[0]) =>
    handleClassify(req, { env: DEMO });

  it("runs the real pipeline on the sample files from the recording", async () => {
    let mode: string | undefined;
    const ledger = await runDetection(seedChat, seedStock, {
      classify: async (req) => {
        const res = await classify(req);
        mode = res.mode;
        return res;
      },
    });
    expect(mode).toBe("demo");
    expect(ledger.source).toBe("live");
    expect(ledger.items.map((i) => [i.kind, i.chat.line, i.sheet.row])).toEqual([
      ["stock_short", 11, 2],
      ["date_conflict", 13, 3],
      ["qty_mismatch", 15, 4],
    ]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("answers no_recording for files it has no recording for, and the UI says the rules answered", async () => {
    const chat = "26/11/2026, 08:05 - Celia: Bodega Sur tiene 40 cajas de aceite vegetal 900ml.";
    const csv =
      "sku,producto,stock,cliente,pedido,precio\nACE-900,Aceite Vegetal 900ml,5,Bodega Sur,40,8.50";
    const ledger = await runDetection(chat, csv, { classify });
    expect(ledger.source).toBe("sample");
    await expect(
      classify({ promptId: "contradiction-v2", promptHash: await promptHash(), pairs: [] }),
    ).rejects.toThrow("no_recording");
    expect(fallbackText("no_recording")).toMatch(/respondieron las reglas/);
  });
  it("rejects a prompt hash that does not match", async () => {
    await expect(
      classify({ promptId: "contradiction-v2", promptHash: "bad", pairs: [] }),
    ).rejects.toThrow("prompt_mismatch");
  });
  it("fails with missing_key in live mode without a key", async () => {
    await expect(
      handleClassify(
        { promptId: "contradiction-v2", promptHash: "x", pairs: [] },
        { env: { BOLETE_AI_MODE: "live" } },
      ),
    ).rejects.toThrow("missing_key");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

async function promptHash() {
  const { contradictionPrompt } = await import("@/lib/prompts");
  return hashPrompt(contradictionPrompt("contradiction-v2")!);
}

describe("ask handler", () => {
  const port = (context: string, question: string) =>
    hashPrompt(askPrompt).then((promptHash) =>
      handleAsk({ promptId: "ask-v1", promptHash, question, context }, { env: DEMO }),
    );

  it.each(DEMO_QUESTIONS)(
    "answers the suggested question %s with cited lines or rows",
    async (q) => {
      let mode: string | undefined;
      const out = await askBoleteLocal(q, seedChat, seedStock, async (context, question) => {
        const res = await port(context, question);
        mode = res.mode;
        return res;
      });
      expect(mode).toBe("demo");
      expect(out.answerEs).not.toBe(NOT_FOUND);
      expect(out.citations.length).toBeGreaterThan(0);
      expect(fetchSpy).not.toHaveBeenCalled();
    },
  );
  it("falls back to the rules, with citations, for a question without a recording", async () => {
    const out = await askBoleteLocal("¿Cuánto azúcar hay?", seedChat, seedStock, port);
    expect(out.answerEs).toBe(NO_RECORDING);
    expect(out.answerEs).toMatch(/reglas/);
    expect(out.citations.length).toBeGreaterThan(0);
  });
  it("fails with missing_key in live mode without a key", async () => {
    await expect(
      handleAsk(
        {
          promptId: "ask-v1",
          promptHash: await hashPrompt(askPrompt),
          question: "q",
          context: "c",
        },
        { env: { BOLETE_AI_MODE: "live" } },
      ),
    ).rejects.toThrow("missing_key");
  });
  it("trims the question the same way the key is built", async () => {
    const q = DEMO_QUESTIONS[0];
    const out = await askBoleteLocal(`  ${q}  `, seedChat, seedStock, port);
    expect(out.citations.length).toBeGreaterThan(0);
  });
});
