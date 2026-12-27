import { isDeepStrictEqual } from "node:util";

import type { IMotionRow } from "../IMotionRow.ts";
import { compareSessions } from "./compareSessions.ts";

/**
 * Compare a counted request with the same request in a clean process of the
 * same revision. The public reads include those made after the session closed.
 * A probe may add internal events and counters but cannot change a result.
 */
export function compareSessionControl(
  clean: IMotionRow,
  counted: IMotionRow,
): readonly string[] {
  if (
    clean.workload !== "sessions" ||
    counted.workload !== clean.workload ||
    clean.case !== counted.case ||
    clean.storeState !== counted.storeState ||
    !isDeepStrictEqual(clean.input, counted.input)
  )
    return ["different session requests"];
  if (clean.outcome !== "measured" || counted.outcome !== "measured")
    return ["missing measured session control or counted result"];

  const faults: string[] = [];
  if (clean.work !== undefined || counted.work === undefined)
    faults.push("expected a clean control and a counted result");
  for (const [kind, row] of [["clean", clean], ["counted", counted]] as const) {
    const trace = row.trace as { witness?: string } | undefined;
    if (!trace?.witness) faults.push(kind + " session has no witness");
    const closed = row.closed as { witness?: string } | undefined;
    if (row.releaseMs !== undefined && !closed?.witness)
      faults.push(kind + " session has no closed witness");
  }
  // Determine the first differing read before comparing the digests.
  faults.push(...compareSessions(clean, counted));
  const fields = new Set([
    "inputHash",
    "outputHash",
    ...Object.keys(clean),
    ...Object.keys(counted),
  ]);
  for (const name of fields) {
    if (!name.endsWith("Hash")) continue;
    if (typeof clean[name] !== "string" || typeof counted[name] !== "string")
      faults.push("missing " + name);
    else if (clean[name] !== counted[name]) faults.push(name + " differs");
  }
  if (!isDeepStrictEqual(clean.findings, counted.findings))
    faults.push("ordered findings differ");
  return faults;
}
