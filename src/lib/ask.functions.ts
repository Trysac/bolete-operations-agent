import { createServerFn } from "@tanstack/react-start";
import { handleAsk, isAskRequest, type AskRequest, type AskResponse } from "@/lib/model/handlers";

export type { AskRequest, AskResponse };

/** R19: answers a question from the lines and rows sent, through the model port (live or demo). */
export const askBolete = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    if (!isAskRequest(data)) throw new Error("Cuerpo inválido");
    return data;
  })
  .handler(async ({ data }): Promise<AskResponse> => handleAsk(data));
