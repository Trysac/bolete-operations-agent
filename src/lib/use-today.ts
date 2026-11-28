import { useMemo } from "react";
import { REFERENCE_DATE } from "@/lib/rule-status";

/** The clock: the real day for the user's files, the fixed prototype day for sample data. */
export function useToday(live: boolean): Date {
  return useMemo(() => {
    if (live) return new Date();
    const [y, m, d] = REFERENCE_DATE.split("-").map(Number);
    return new Date(y!, m! - 1, d!);
  }, [live]);
}
