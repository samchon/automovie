import { isDeepStrictEqual } from "node:util";

import type { IMotionRow } from "../IMotionRow.ts";

/**
 * Check a probe against the same revision without probes. Even a redundant
 * transfer on the old revision must occur identically in both trials.
 * Only the cross-revision comparison requires the new transfer budget.
 */
export function compareFormationControl(
  clean: IMotionRow,
  counted: IMotionRow,
): string[] {
  if (clean.workload !== "formations" || counted.workload !== clean.workload ||
      clean.outcome !== "measured" || counted.outcome !== "measured")
    return ["missing measured formation control or counted result"];
  const faults: string[] = [];
  if (clean.work !== undefined || counted.work === undefined)
    faults.push("expected a clean control and a counted result");
  if (clean.marked !== undefined)
    faults.push("clean control was marked");
  if (counted.marked !== undefined && !isDeepStrictEqual(counted.marked, { formations: true }))
    faults.push("counted marked differs");
  for (const name of new Set([...Object.keys(clean), ...Object.keys(counted)])) {
    if (name === "work" || name === "marked") continue;
    if (!isDeepStrictEqual(observation(clean[name]), observation(counted[name])))
      faults.push(name + " differs");
  }
  return faults;
}

// A frame sample contains both measured durations and deterministic inputs.
// Keep the number of reads and the deadline, even if both trials missed it.
function observation(value: unknown): unknown {
  if (!value || typeof value !== "object" ||
      !Object.hasOwn(value, "wallMs") || !Object.hasOwn(value, "cpuMs"))
    return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) =>
    !measurements.has(key)));
}

const measurements = new Set([
  "wallMs", "cpuMs", "p50Ms", "p95Ms", "p99Ms", "maxMs",
  "heapUsedBeforeBytes", "heapUsedAfterBytes", "missedFrames",
]);
