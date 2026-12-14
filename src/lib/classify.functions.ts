import { createServerFn } from "@tanstack/react-start";
import { type ClassifyRequest } from "@/engine";
import { handleClassify, isClassifyRequest, type ClassifyResult } from "@/lib/model/handlers";

/**
 * Ports `app/functions/classify.ts` of the Bolete repo. Goes through the model port: live Gemini
 * (key only from the server env) or recorded demo answers. The answer carries its `mode`.
 */
export const classifyPairs = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    if (!isClassifyRequest(data)) throw new Error("Cuerpo inválido");
    return data as ClassifyRequest;
  })
  .handler(async ({ data }): Promise<ClassifyResult> => handleClassify(data));
