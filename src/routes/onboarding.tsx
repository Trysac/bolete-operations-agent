import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  agents,
  mykoAgentMessage,
  mykoQuestions,
  neverAsks,
  onboardingStepLabels,
  sampleAnswers,
  sampleFiles,
} from "@/data/onboarding";
import { PrinciplesFooter } from "@/components/PrinciplesFooter";
import { BoleteWordmark } from "@/components/BoleteBrand";
import { outcomeChips, promiseLine } from "@/lib/design";
import {
  completeOnboarding,
  markJustOnboarded,
  setLedger,
  setSources,
  setLoadedFiles,
  setSheetLink,
  setUsingSampleData,
  useAppState,
} from "@/lib/app-state";
import { runReview } from "@/lib/review";
import { MicIcon } from "@/components/MicIcon";
import type { MediaFile } from "@/lib/media";
import {
  checkSheetText,
  plural,
  readChatFile,
  readSheetFile,
  type FileCheck,
} from "@/lib/read-files";
import { pastedToCsv } from "@/lib/paste-sheet";
import { fetchSheetCsv } from "@/lib/sheets.functions";
import { useDictation } from "@/lib/speech";
import { SourceLabel } from "@/components/SourceLabel";
import { SourceMap } from "@/components/SourceMap";
import { takeSharedFile } from "@/lib/pwa";
import { TourStartButton } from "@/components/Tour";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Bienvenida · Bolete" },
      { name: "description", content: "Conoce a Bolete, el agente de operaciones de Mycelium AI." },
      { property: "og:title", content: "Bienvenida · Bolete" },
      {
        property: "og:description",
        content: "Conoce a Bolete, el agente de operaciones de Mycelium AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Onboarding,
});

const primaryBtn =
  "rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40";
const secondaryBtn =
  "rounded-lg border border-hairline bg-background px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent";

function Onboarding() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("compartido") === "1") setStep(1);
  }, []);
  const { usingSampleData } = useAppState();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center justify-between gap-4 px-4 sm:px-6 md:px-10 py-7">
        <BoleteWordmark />
        <div className="flex flex-wrap items-center gap-4 sm:gap-8">
          <Progress step={step} />
          <SourceLabel sample={usingSampleData} />
          <TourStartButton className="text-sm text-muted-foreground" />
        </div>
      </header>
      <main className="flex flex-1 justify-center px-4 sm:px-6 md:px-10 py-8">
        <div className="w-full max-w-3xl">
          {step === 0 && <StepQuestions onDone={() => setStep(1)} />}
          {step === 1 && <StepSources onDone={() => setStep(2)} />}
          {step === 2 && <StepMap onDone={() => setStep(3)} />}
          {step === 3 && <StepSummary />}
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="mt-8 text-sm text-muted-foreground hover:text-foreground"
            >
              Atrás
            </button>
          )}
        </div>
      </main>
      <PrinciplesFooter />
    </div>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-3 sm:gap-6" aria-label="Progreso">
      {onboardingStepLabels.map((label, i) => (
        <li
          key={label}
          className="flex items-center gap-2"
          aria-current={i === step ? "step" : undefined}
        >
          <span
            className={`flex size-6 items-center justify-center rounded-full font-mono text-[11px] ${
              i <= step
                ? "bg-primary text-primary-foreground"
                : "border border-hairline text-muted-foreground"
            }`}
          >
            {i + 1}
          </span>
          <span
            className={`sr-only sm:not-sr-only text-sm ${i === step ? "font-medium text-foreground" : "text-muted-foreground"}`}
          >
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}

function StepTitle({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8">
      <p className="font-mono text-xs text-muted-foreground">Paso {n} de 4</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">{title}</h1>
      {children && <p className="mt-2 text-muted-foreground">{children}</p>}
    </div>
  );
}

function MykoAvatar() {
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-sm font-semibold text-primary-foreground"
    >
      M
    </span>
  );
}

function MykoBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <MykoAvatar />
      <div className="max-w-[80%] rounded-xl rounded-tl-sm border border-hairline bg-surface px-4 py-3 text-sm">
        {children}
      </div>
    </div>
  );
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] rounded-xl rounded-tr-sm bg-primary px-4 py-3 text-sm text-primary-foreground">
        {children}
      </div>
    </div>
  );
}

function StepQuestions({ onDone }: { onDone: () => void }) {
  const [answers, setAnswers] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const voice = useDictation(setDraft);
  const finished = answers.length >= mykoQuestions.length;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = draft.trim();
    if (!value) return;
    setAnswers((a) => [...a, value]);
    setDraft("");
  };

  return (
    <section>
      <p className="font-heading text-2xl font-semibold leading-snug tracking-tight">
        {promiseLine}
      </p>
      <ul className="mt-4 mb-10 flex flex-wrap gap-2" aria-label="Lo que obtienes">
        {outcomeChips.map((c) => (
          <li
            key={c}
            className="rounded-full border border-hairline bg-surface px-3 py-1 text-sm text-foreground"
          >
            {c}
          </li>
        ))}
      </ul>
      <StepTitle n={1} title="Myko te pregunta">
        Myko es la guía de Mycelium. Tres preguntas para abrir los agentes correctos.
      </StepTitle>
      <div className="flex flex-col gap-4 rounded-xl border border-hairline bg-background p-6">
        {mykoQuestions.slice(0, Math.min(answers.length + 1, mykoQuestions.length)).map((q, i) => (
          <div key={q} className="flex flex-col gap-4">
            <MykoBubble>{q}</MykoBubble>
            {answers[i] && <UserBubble>{answers[i]}</UserBubble>}
          </div>
        ))}
        {finished && (
          <MykoBubble>
            <p>{mykoAgentMessage}</p>
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Agentes">
              {agents.map((a) => (
                <li
                  key={a.name}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${
                    a.active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-hairline bg-muted text-muted-foreground opacity-60"
                  }`}
                >
                  {!a.active && <LockIcon />}
                  {a.name}
                </li>
              ))}
            </ul>
          </MykoBubble>
        )}
        {!finished && (
          <form onSubmit={submit} className="mt-2 flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Tu respuesta"
              placeholder="Escribe tu respuesta"
              className="min-w-0 flex-1 rounded-lg border border-hairline bg-surface px-4 py-2.5 text-sm outline-hidden focus:border-primary"
            />
            {voice.supported && (
              <button
                type="button"
                onClick={voice.toggle}
                aria-pressed={voice.listening}
                aria-label={voice.listening ? "Detener dictado" : "Responder con voz"}
                title={voice.listening ? "Detener dictado" : "Responder con voz"}
                className={`rounded-lg border px-3 py-2.5 text-sm ${
                  voice.listening
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-hairline bg-surface text-foreground hover:border-primary"
                }`}
              >
                <MicIcon />
              </button>
            )}
            <button type="submit" className={primaryBtn} disabled={!draft.trim()}>
              Enviar
            </button>
          </form>
        )}
        {!finished && voice.supported && (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {voice.error ||
              (voice.listening
                ? "Te escucho… habla y luego pulsa Enviar."
                : "Puedes responder con voz. Tu navegador puede enviar el audio a su servicio de dictado; Bolete no lo guarda.")}
          </p>
        )}
      </div>
      <div className="mt-6 flex items-center justify-between">
        {!finished ? (
          <button
            type="button"
            onClick={() => setAnswers([...sampleAnswers])}
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Usar respuestas de ejemplo
          </button>
        ) : (
          <span />
        )}
        <button type="button" className={primaryBtn} disabled={!finished} onClick={onDone}>
          Continuar
        </button>
      </div>
    </section>
  );
}

function LockIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-label="Cerrado"
    >
      <rect x="3" y="7" width="10" height="7" rx="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}

type Slot = {
  name: string;
  error: string;
  summary?: string;
  text?: string;
  reading?: boolean;
  media?: MediaFile[];
  /** R25: the Google Sheets link this sheet was read from. */
  link?: string;
  /** R36: the file and worksheets of an .xlsx with more than one, to read another worksheet. */
  file?: File;
  sheet?: string;
  sheets?: { name: string; usable: boolean }[];
};

function StepSources({ onDone }: { onDone: () => void }) {
  const [chat, setChat] = useState<Slot>({ name: "", error: "" });
  const [stock, setStock] = useState<Slot>({ name: "", error: "" });
  const [sample, setSample] = useState(false);
  const [readMedia, setReadMedia] = useState(false);
  /** R28: more chat exports read in the same review (audios and photos only from the first). */
  const [extra, setExtra] = useState<{ name: string; text: string; summary: string }[]>([]);
  const [extraError, setExtraError] = useState("");
  const ready = sample || Boolean(chat.text && stock.text);
  const addChat = async (file: File) => {
    setExtraError("");
    const check = await readChatFile(file);
    if (!check.ok) return setExtraError(check.error);
    setSample(false);
    setExtra((list) => [
      ...list.filter((c) => c.name !== file.name),
      { name: file.name, text: check.text, summary: check.summary },
    ]);
  };

  const useSample = () => {
    setChat({ name: sampleFiles.chat, error: "" });
    setStock({ name: sampleFiles.stock, error: "" });
    setSample(true);
  };

  // Files are read and checked here, in the browser, so problems show before anything runs.
  const pick = async (kind: "chat" | "stock", file: File) => {
    const set = kind === "chat" ? setChat : setStock;
    setSample(false);
    set({ name: file.name, error: "", reading: true });
    const check = kind === "chat" ? await readChatFile(file) : await readSheetFile(file);
    set(
      check.ok
        ? {
            name: file.name,
            error: "",
            summary: check.summary,
            text: check.text,
            ...(check.media ? { media: check.media } : {}),
            ...(check.sheets ? { file, sheet: check.sheet, sheets: check.sheets } : {}),
          }
        : { name: "", error: check.error },
    );
  };
  // R40: a chat shared to the installed app lands here already loaded.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("compartido") !== "1") return;
    void takeSharedFile().then((f) => f && void pick("chat", f));
  }, []);
  const media = chat.media ?? [];
  /** R36: read another worksheet of the same .xlsx. */
  const pickSheet = async (name: string) => {
    const file = stock.file;
    if (!file) return;
    const check = await readSheetFile(file, name);
    setStock((s) =>
      check.ok
        ? { ...s, error: "", summary: check.summary, text: check.text, sheet: check.sheet ?? name }
        : (() => {
            const { text: _t, summary: _m, ...rest } = s;
            return { ...rest, error: check.error, sheet: name };
          })(),
    );
  };

  return (
    <section>
      <StepTitle n={2} title="Conecta tus fuentes">
        Bolete lee una copia de tus archivos. Nada se modifica en el origen.
      </StepTitle>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <DropZone
          label="Chat de WhatsApp exportado (.txt o .zip)"
          accept=".txt,.zip"
          slot={chat}
          onFile={(f) => void pick("chat", f)}
        />
        <DropZone
          label="Planilla de stock (.csv o .xlsx)"
          accept=".csv,.xlsx"
          slot={stock}
          onFile={(f) => void pick("stock", f)}
          onSheet={(n) => void pickSheet(n)}
        />
      </div>
      {chat.text && (
        <div className="mt-3 rounded-lg border border-hairline bg-surface p-3 text-sm">
          <label htmlFor="extra-chat" className="font-medium">
            Agregar otro chat de WhatsApp
          </label>
          <span className="text-muted-foreground">
            {" "}
            · Reviso todos juntos y cada cita dice de qué chat viene.
          </span>
          <input
            id="extra-chat"
            type="file"
            accept=".txt,.zip"
            className="mt-2 block text-sm"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void addChat(f);
              e.target.value = "";
            }}
          />
          {extra.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1">
              {extra.map((c) => (
                <li key={c.name} className="flex items-baseline justify-between gap-4">
                  <span className="truncate">
                    <span className="font-mono text-xs">{c.name}</span> · {c.summary}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExtra((list) => list.filter((x) => x.name !== c.name))}
                    className="shrink-0 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          )}
          {extraError && (
            <p role="alert" className="mt-2 text-destructive">
              {extraError}
            </p>
          )}
        </div>
      )}
      <p className="mt-3 text-sm text-muted-foreground">
        En WhatsApp: abre el chat, menú, Más, Exportar chat. Elige Incluir archivos si quieres que
        lea audios y fotos.{" "}
        <a className="underline" href="/demo/andina-chat-media.zip" download>
          Descargar un chat de ejemplo con audio y foto
        </a>
        . Para ver qué cambió entre dos revisiones, sube luego la{" "}
        <a className="underline" href="/demo/andina-stock-day2.csv" download>
          planilla de ejemplo del día 2
        </a>
        .
      </p>
      {media.length > 0 && (
        <label className="mt-3 flex items-start gap-2 rounded-lg border border-hairline bg-surface p-3 text-sm">
          <input
            id="read-media"
            type="checkbox"
            className="mt-0.5"
            checked={readMedia}
            onChange={(e) => setReadMedia(e.target.checked)}
          />
          <span>
            Leer {mediaCount(media)} del chat. Se envían a Gemini para pasarlos a texto; nada más
            sale de tu equipo.
          </span>
        </label>
      )}
      <PasteSheet
        onRead={(name, check, link) => {
          setSample(false);
          setStock(
            check.ok
              ? {
                  name,
                  error: "",
                  summary: check.summary,
                  text: check.text,
                  ...(link ? { link } : {}),
                }
              : { name: "", error: check.error },
          );
        }}
      />
      <div className="mt-6">
        <button type="button" className={secondaryBtn} onClick={useSample}>
          Usar datos de ejemplo
        </button>
      </div>
      <div className="mt-8 rounded-xl border border-hairline bg-surface p-6">
        <h2 className="font-heading text-base font-semibold">Bolete nunca te pedirá</h2>
        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 text-sm text-muted-foreground">
          {neverAsks.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-8 flex justify-end">
        <button
          type="button"
          className={primaryBtn}
          disabled={!ready}
          onClick={() => {
            setLoadedFiles({
              chat: chat.name,
              stock: stock.name,
              ...(chat.summary ? { chatSummary: chat.summary } : {}),
              ...(stock.summary ? { stockSummary: stock.summary } : {}),
            });
            setSheetLink(sample ? null : (stock.link ?? null));
            const chats = {
              chatName: chat.name,
              ...(extra.length > 0
                ? { extraChats: extra.map(({ name, text }) => ({ name, text })) }
                : {}),
            };
            setSources(
              sample || !chat.text || !stock.text
                ? null
                : { chat: chat.text, stock: stock.text, ...chats },
            );
            if (sample || !chat.text || !stock.text) {
              setLedger(null);
              setUsingSampleData(true);
            } else {
              void runReview(chat.text, stock.text, readMedia ? media : [], undefined, chats);
            }
            onDone();
          }}
        >
          Continuar
        </button>
      </div>
    </section>
  );
}

/** R13: a table pasted from Excel/Sheets, or a Google Sheets link read once on the server. */
function PasteSheet({
  onRead,
}: {
  onRead: (name: string, check: FileCheck, link?: string) => void;
}) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const read = async () => {
    const v = value.trim();
    if (!v) return;
    if (/^https?:\/\//i.test(v)) {
      setBusy(true);
      const res = await fetchSheetCsv({ data: { link: v } }).catch(() => ({
        ok: false as const,
        error: "No pude leer el link. Intenta de nuevo.",
      }));
      setBusy(false);
      onRead(
        "Google Sheets",
        res.ok ? checkSheetText(res.csv) : { ok: false, error: res.error },
        res.ok ? v : undefined,
      );
    } else {
      onRead("Tabla pegada", checkSheetText(pastedToCsv(v)));
    }
  };
  return (
    <div className="mt-4 rounded-xl border border-hairline bg-surface p-4">
      <label htmlFor="paste-sheet" className="text-sm font-medium">
        O pega la tabla de stock, o el link de Google Sheets
      </label>
      <textarea
        id="paste-sheet"
        rows={3}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="sku, producto, stock, cliente, pedido, fecha_entrega"
        className="mt-2 w-full rounded-lg border border-hairline bg-background p-2 font-mono text-xs"
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          El link se lee una vez y debe estar compartido como "Cualquier persona con el enlace".
        </p>
        <button
          type="button"
          className={secondaryBtn}
          disabled={busy || !value.trim()}
          onClick={() => void read()}
        >
          {busy ? "Leyendo..." : "Leer tabla"}
        </button>
      </div>
    </div>
  );
}

/** "2 audios y 1 foto". */
function mediaCount(media: MediaFile[]): string {
  const a = media.filter((m) => m.via === "audio").length;
  const f = media.length - a;
  const parts = [a ? plural(a, "audio", "audios") : "", f ? plural(f, "foto", "fotos") : ""];
  return parts.filter(Boolean).join(" y ");
}

function DropZone({
  label,
  accept,
  slot,
  onFile,
  onSheet,
}: {
  label: string;
  accept: string;
  slot: Slot;
  onFile: (f: File) => void;
  onSheet?: (name: string) => void;
}) {
  const [over, setOver] = useState(false);
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files[0];
    if (f) onFile(f);
  };
  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onFile(f);
    e.target.value = "";
  };
  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center transition-colors ${
          slot.name
            ? "border-primary bg-accent"
            : over
              ? "border-primary bg-surface"
              : "border-hairline bg-surface hover:bg-accent"
        }`}
      >
        <span className="text-sm font-medium">{label}</span>
        {slot.reading ? (
          <span className="text-xs text-muted-foreground">Leyendo {slot.name}</span>
        ) : slot.name ? (
          <>
            <span className="font-mono text-xs text-primary">Cargado: {slot.name}</span>
            {slot.summary && (
              <span className="text-xs text-muted-foreground">Leí {slot.summary}</span>
            )}
          </>
        ) : (
          <span className="text-xs text-muted-foreground">
            Arrastra el archivo o haz clic para elegirlo
          </span>
        )}
        <input
          type="file"
          accept={accept}
          className="sr-only"
          onChange={onChange}
          aria-label={label}
        />
      </label>
      {slot.sheets && onSheet && (
        <div className="mt-2 text-sm">
          <label htmlFor="sheet-pick" className="text-muted-foreground">
            Hoja del Excel:{" "}
          </label>
          <select
            id="sheet-pick"
            value={slot.sheet}
            onChange={(e) => onSheet(e.target.value)}
            className="rounded-lg border border-hairline bg-surface px-2 py-1"
          >
            {slot.sheets.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
                {s.usable ? "" : " (sin columnas de stock)"}
              </option>
            ))}
          </select>
        </div>
      )}
      {slot.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {slot.error}
        </p>
      )}
    </div>
  );
}

function StepMap({ onDone }: { onDone: () => void }) {
  return (
    <section>
      <StepTitle n={3} title="Mapa de fuentes">
        Así se conectan tus fuentes con Bolete.
      </StepTitle>
      <SourceMap />
      <div className="mt-8 flex justify-end">
        <button type="button" className={primaryBtn} onClick={onDone}>
          Continuar
        </button>
      </div>
    </section>
  );
}

function StepSummary() {
  useEffect(() => completeOnboarding(), []);
  const { files, sources } = useAppState();
  const chats = 1 + (sources?.extraChats?.length ?? 0);
  return (
    <section>
      <StepTitle n={4} title="Listo para empezar" />
      <div className="rounded-xl border border-hairline bg-surface p-10">
        <p className="font-heading text-2xl font-semibold tracking-tight">
          Leí {plural(chats, "chat", "chats")} y 1 planilla
        </p>
        {(files.chatSummary || files.stockSummary) && (
          <ul className="mt-3 flex flex-col gap-1 font-mono text-xs text-muted-foreground">
            {files.chatSummary && <li>Chat: {files.chatSummary}</li>}
            {files.stockSummary && <li>Planilla: {files.stockSummary}</li>}
          </ul>
        )}
        <p className="mt-2 text-muted-foreground">
          Preparé una primera lectura de tu operación. Cada hallazgo cita su fuente.
        </p>
        <Link
          to="/radiografia"
          onClick={() => markJustOnboarded(true)}
          className={`${primaryBtn} mt-8 inline-block`}
        >
          Ver mi radiografía del día uno
        </Link>
      </div>
    </section>
  );
}
