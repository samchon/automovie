import type { IMotionRow } from "../IMotionRow.ts";

/** Instrumentation may change timing and work, but must preserve the observed answer. */
export function comparedFields(clean: IMotionRow, observed: IMotionRow): Set<string> {
  return new Set([
    "input", "workload", "case", "outcome", "findings", "events", "errors", "reason",
    "found", "known", "told", "links", "reference", "margin", "fps", "duration", "frames",
    ...(clean.workload === "garment-fit" ? ["particles"] : []),
    // CPU profiling and its reference both run without owner probes. The
    // counted session path compares decoded public reads in compareSessionControl.
    ...(clean.workload === "sessions" ? [
      "storeState", "sharedEntries", "sharedBytes", "trace", "closed", "parity",
    ] : []),
    ...[...Object.keys(clean), ...Object.keys(observed)].filter((key) => key.endsWith("Hash")),
  ]);
}
