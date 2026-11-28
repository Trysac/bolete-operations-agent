import { useState } from "react";
import { hashPrompt } from "@/engine";
import askPrompt from "@/engine/ask-v1.md?raw";
import { askBoleteLocal, type Answer } from "@/lib/ask";
import { askBolete } from "@/lib/ask.functions";
import { addAskSpend, useSources } from "@/lib/app-state";
import { useDictation } from "@/lib/speech";
import { MicIcon } from "@/components/MicIcon";

/** R19: Rosa asks about her files; the answer cites chat lines and sheet rows, or says it is not there. */
export function AskBolete() {
  const { chat, stock } = useSources();
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const voice = useDictation(setQuestion);

  const ask = async () => {
    const q = question.trim();
    if (!q || asking) return;
    setAsking(true);
    setAnswer(null);
    const promptHash = await hashPrompt(askPrompt);
    const out = await askBoleteLocal(q, chat, stock, async (context) => {
      const res = await askBolete({
        data: { promptId: "ask-v1", promptHash, question: q, context },
      });
      // R24: count this call in "Cómo lo revisé".
      if (res.usage) addAskSpend(res.usage);
      return res;
    });
    setAnswer(out);
    setAsking(false);
  };

  return (
    <section className="mt-10" aria-labelledby="ask-bolete">
      <h2 id="ask-bolete" className="font-heading text-lg font-semibold">
        Pregúntale a Bolete
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Busco en tu chat y tu planilla y te respondo con la línea o la fila. Solo envío a Gemini lo
        que tiene que ver con tu pregunta.
      </p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void ask();
        }}
      >
        <input
          id="ask-question"
          value={question}
          maxLength={500}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="¿Cuánto aceite pidió Bodega Sur?"
          className="min-w-0 flex-1 rounded-lg border border-hairline bg-surface px-3 py-2.5 text-sm"
        />
        {voice.supported && (
          <button
            type="button"
            onClick={voice.toggle}
            aria-pressed={voice.listening}
            aria-label={voice.listening ? "Detener dictado" : "Preguntar con voz"}
            title={voice.listening ? "Detener dictado" : "Preguntar con voz"}
            className={`rounded-lg border px-3 py-2.5 text-sm ${
              voice.listening
                ? "border-primary bg-primary text-primary-foreground"
                : "border-hairline bg-surface text-foreground hover:border-primary"
            }`}
          >
            <MicIcon />
          </button>
        )}
        <button
          type="submit"
          disabled={asking || !question.trim()}
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          {asking ? "Buscando…" : "Preguntar"}
        </button>
      </form>
      {voice.error && <p className="mt-2 text-sm text-muted-foreground">{voice.error}</p>}
      {answer && (
        <div className="mt-4 rounded-xl border border-hairline bg-surface p-5" aria-live="polite">
          <p id="ask-answer" className="text-sm">
            {answer.answerEs}
          </p>
          {answer.citations.length > 0 && (
            <p className="mt-2 font-mono text-xs text-muted-foreground">
              {answer.citations
                .map((c) => ("lineNo" in c ? `Chat línea ${c.lineNo}` : `Planilla fila ${c.rowNo}`))
                .join(" · ")}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
