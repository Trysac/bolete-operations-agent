import { useEffect, useRef, useState } from "react";

/**
 * Voice answers for Myko's questions through the browser's own Web Speech API. No audio is stored
 * by Bolete; the browser may send it to its speech service (Chrome does), which the UI says.
 */

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionCtor = new () => Recognition;

/** The SpeechRecognition constructor, or undefined when the browser has none (Firefox, SSR). */
export function speechRecognitionCtor(w: unknown): RecognitionCtor | undefined {
  if (!w || typeof w !== "object") return undefined;
  const g = w as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  const ctor = g.SpeechRecognition ?? g.webkitSpeechRecognition;
  return typeof ctor === "function" ? (ctor as RecognitionCtor) : undefined;
}

/** Joins the transcript of every result so far. */
export function transcriptOf(results: ArrayLike<ArrayLike<{ transcript: string }>>): string {
  return Array.from(results, (r) => r[0]?.transcript ?? "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Dictation state for one text field. `supported` is false until mounted in a capable browser. */
export function useDictation(onText: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef<Recognition | null>(null);
  const cb = useRef(onText);
  cb.current = onText;

  useEffect(() => {
    setSupported(Boolean(speechRecognitionCtor(globalThis.window)));
    return () => rec.current?.stop();
  }, []);

  const toggle = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const Ctor = speechRecognitionCtor(globalThis.window);
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "es-419";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => cb.current(transcriptOf(e.results));
    r.onerror = (e) =>
      setError(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "No tengo permiso para usar el micrófono."
          : e.error === "no-speech"
            ? "No escuché nada. Intenta de nuevo."
            : "No pude usar el dictado. Escribe tu respuesta.",
      );
    r.onend = () => setListening(false);
    rec.current = r;
    setError("");
    setListening(true);
    r.start();
  };

  return { supported, listening, error, toggle };
}
