import { hashPrompt } from "@/engine";
import mediaPrompt from "@/engine/media-v1.md?raw";
import { runDetection, type ExtraChat, type RunInfo } from "@/lib/detection";
import { applyTranscripts, mediaRunInfo, transcribeAll, type MediaFile } from "@/lib/media";
import { transcribeMedia } from "@/lib/media.functions";
import { classifyPairs } from "@/lib/classify.functions";
import { getAppState, setDetecting, setLedger, setSources } from "@/lib/app-state";

/**
 * One review: read voice notes and photos (when sent), then find contradictions. Used by
 * onboarding and by "Volver a leer la planilla" (R25), which reuses the chat already read and
 * keeps the media info of that first read.
 */
export async function runReview(
  chatText: string,
  csvText: string,
  media: MediaFile[],
  keepMedia?: RunInfo["media"],
  /** R28: the first chat's file name and the other chats in this review. Media is read only from the first. */
  chats: { chatName?: string; extraChats?: ExtraChat[] } = {},
) {
  setDetecting(true);
  try {
    let chat = chatText;
    let mediaRun = keepMedia;
    if (media.length > 0) {
      const promptHash = await hashPrompt(mediaPrompt);
      const t0 = Date.now();
      const got = await transcribeAll(media, (f) =>
        transcribeMedia({
          data: { promptId: "media-v1", promptHash, mime: f.mime, base64: f.base64 },
        }),
      );
      chat = applyTranscripts(chatText, got);
      mediaRun = mediaRunInfo(media.length, got, Date.now() - t0);
    }
    const more = {
      ...(chats.chatName ? { chatName: chats.chatName } : {}),
      ...(chats.extraChats?.length ? { extraChats: chats.extraChats } : {}),
    };
    setSources({ chat, stock: csvText, ...more });
    const ledger = await runDetection(
      chat,
      csvText,
      { classify: (req) => classifyPairs({ data: req }) },
      { aliases: getAppState().aliases, ...more },
    );
    setLedger(
      mediaRun && ledger.run ? { ...ledger, run: { ...ledger.run, media: mediaRun } } : ledger,
    );
  } catch {
    setLedger({ source: "sample", items: [], fallbackReason: "error" });
  }
}
