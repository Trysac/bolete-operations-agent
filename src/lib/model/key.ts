import { hashPrompt } from "../../engine/run";

/** JSON with object keys sorted at every level, so the same data always gives the same text. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** `<promptId>@<sha-256 of the canonical JSON user payload>`; works on Node and on Workers. */
export async function requestKey(promptId: string, payload: unknown): Promise<string> {
  return `${promptId}@${await hashPrompt(canonicalJson(payload))}`;
}
