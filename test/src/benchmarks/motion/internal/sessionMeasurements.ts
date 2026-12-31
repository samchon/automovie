import type { IMotionRow } from "../IMotionRow.ts";
import { isSessionTrial } from "./isSessionTrial.ts";
import { sessionRequests } from "./sessionRequests.ts";

/**
 * Check the stages owed by this request before aggregating any repeats.
 * A skipped stage costs zero. A missing stage means the trial is incomplete,
 * even when the instrumented and clean bundles both omitted it.
 */
export function sessionMeasurements(): (row: IMotionRow) => string[] {
  const plans = new Map<string, Map<string, sessionRequests.IBatch>>();
  return (row) => validate(row, lookup);

  function lookup(scene: string, label: string) {
    let pending = plans.get(scene);
    if (!pending) {
      pending = new Map();
      for (const batch of sessionRequests(scene))
        for (const request of batch.requests)
          if (!pending.has(request.label)) pending.set(request.label, batch);
      plans.set(scene, pending);
    }
    return pending.get(label);
  }
}

function validate(
  row: IMotionRow,
  lookup: (scene: string, label: string) => sessionRequests.IBatch | undefined,
): string[] {
  const faults: string[] = [];
  const scene = row.input.scene;
  if (!scene) return ["missing session scene"];
  function check(
    record: unknown,
    prefix: string,
    fields: readonly string[],
    signed = false,
  ): void {
    for (const name of fields) {
      const value: unknown = record && typeof record === "object" && Object.hasOwn(record, name)
        ? Reflect.get(record, name)
        : undefined;
      if (typeof value !== "number" || !Number.isFinite(value) || (!signed && value < 0))
        faults.push("missing or invalid " + prefix + name);
    }
  }

  check(row, "", ["setupMs", "throughDeliveryMs", "rss", "processPeakRssBytes"]);
  check(row.timing, "timing.", ["wallMs", "cpuMs"]);
  if (isSessionTrial(scene)) {
    if (row.case !== "cold" || row.storeState !== "cold")
      faults.push("expected an independent cold trial");
    check(row.setup, "setup.", ["wallMs", "cpuMs"]);
    check(row, "", ["openBytes"], true);
    return faults;
  }

  const label = row.case;
  const batch = label === undefined ? undefined : lookup(scene, label);
  if (!batch) return [...faults, "unknown session request"];
  const state = batch.state === "cold" && batch.requests[0]!.label !== label
    ? "retained" : batch.state;
  if (row.storeState !== state) faults.push("expected session store state " + state);
  check(row, "", ["editInputMs", "observationMs", "sharedBytes", "sharedEntries"]);
  check(row.stages, "stages.", [
    "publishMs", "materializeMs", "reportMs", "prepareMs", "firstReadMs",
    "furtherReadsMs", "storeMs", "restoreMs", "restoredPrepareMs",
    "restoredReadMs", "retainedReadMs",
  ]);
  check(row.sessionHeapDelta, "sessionHeapDelta.", ["openBytes", "heldBytes", "closedBytes"], true);
  if (batch.requests.at(-1)!.label === label) {
    check(row, "", ["releaseMs", "closedReadMs", "throughReleaseMs"]);
    if (!(row.closed as { witness?: string } | undefined)?.witness)
      faults.push("missing closed session witness");
  } else if (row.closed !== undefined || row.releaseMs !== undefined)
    faults.push("session closed before the last request");
  return faults;
}
