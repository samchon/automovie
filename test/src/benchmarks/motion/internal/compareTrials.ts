import { isDeepStrictEqual } from "node:util";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { comparedFields } from "./comparedFields.ts";
import { compareFormationControl } from "./compareFormationControl.ts";
import { compareRows } from "./compareRows.ts";
import { compareSessionControl } from "./compareSessionControl.ts";
import type { groupCases } from "./groupCases.ts";
import { sessionMeasurements } from "./sessionMeasurements.ts";
import { summarizeTrials } from "./summarizeTrials.ts";

/**
 * Check instrumented results against each revision's own uninstrumented
 * requests before comparing revisions. An earlier request can look faster
 * when the session loses a later demand, so decide the complete sequence
 * before publishing any ratios.
 */
export function compareTrials(
  workload: Pick<IMotionWorkload, "required" | "compare" | "exact" | "comparesByEquality">,
  cases: readonly groupCases.ICase[],
  controls: readonly groupCases.ICase[] | undefined,
  failed: boolean,
  read: IMotionWorkload.IRead,
  counted: boolean = controls !== undefined,
): compareTrials.ICompared[] {
  let measurements: ReturnType<typeof sessionMeasurements> | undefined;
  const issues = cases.map((found) => [...found.faults]);
  for (const [index, found] of cases.entries()) {
    const faults = issues[index]!;
    const reference = found.base[0];
    if (found.base.length !== found.head.length) faults.push("different numbers of trials");
    for (const side of ["base", "head"] as const) {
      const repeats = found.repeats[side];
      if (repeats.length !== found[side].length || repeats.some((repeat, i) => repeat !== i + 1))
        faults.push(side + " has missing or misordered trial numbers");
      for (const [i, row] of found[side].entries()) {
        if (row.outcome !== "measured") continue;
        const at = side + ", trial " + repeats[i];
        if (found.workload === "first-touch") {
          if (typeof row.links !== "number" || !Number.isSafeInteger(row.links) || row.links < 1)
            faults.push(at + " has no positive first-touch call count");
          if (reference?.outcome === "measured" && reference.links !== row.links)
            faults.push(at + " changed the first-touch call count");
          const span = row.search;
          if (!span || typeof span !== "object" || Object.keys(span).length !== 2 ||
              !("wallMs" in span) || typeof span.wallMs !== "number" ||
              !("cpuMs" in span) || typeof span.cpuMs !== "number")
            faults.push(at + " has no complete first-touch search span");
        }
        if (counted) {
          if (!row.work || typeof row.work !== "object" || Array.isArray(row.work))
            faults.push(at + " has no work record for the requested counts");
        } else if (row.work !== undefined)
          faults.push(at + " has unexpected work in an uninstrumented trial");
        if (found.workload === "formations" && !controls && counted)
          faults.push(at + " has no clean control for a counted formation");
        if (found.workload !== "sessions") continue;
        measurements ??= sessionMeasurements();
        for (const problem of measurements(row)) faults.push(at + ": " + problem);
        if (!controls && (counted || row.work !== undefined))
          faults.push(at + " has no clean control for a counted session");
        if (reference?.outcome === "measured" && reference.storeState !== row.storeState)
          faults.push(at + " changed the session store state");
        if (controls) continue;
        if (!(row.trace as { witness?: string } | undefined)?.witness)
          faults.push(at + " has no session witness");
        if (row.releaseMs !== undefined && !(row.closed as { witness?: string } | undefined)?.witness)
          faults.push(at + " has no closed witness");
      }
    }
  }
  if (controls)
    for (const [index, found] of cases.entries()) {
      const formation = found.workload === "formations";
      const session = found.workload === "sessions";
      const label = formation ? "formation" : session ? "session" : found.workload;
      const compare = formation ? compareFormationControl : compareSessionControl;
      const reference = controls[index];
      const faults = issues[index]!;
      if (!reference) {
        faults.push("missing clean " + label + " control");
        continue;
      }
      for (const problem of reference.faults)
        faults.push("clean " + label + " control: " + problem);
      for (const side of ["base", "head"] as const) {
        const clean = reference[side][0];
        if (reference[side].length !== 1 || !clean ||
            reference.repeats[side].length !== 1 || reference.repeats[side][0] !== 1) {
          faults.push(side + " requires one clean " + label + " control");
          continue;
        }
        if (session) {
          measurements ??= sessionMeasurements();
          for (const problem of measurements(clean))
            faults.push(side + " clean control: " + problem);
        }
        for (const [i, row] of found[side].entries()) {
          if (!formation && !session) {
            for (const field of comparedFields(clean, row))
              if (!isDeepStrictEqual(clean[field], row[field]))
                faults.push(side + ", trial " + found.repeats[side][i] + " against clean: " + field + " differs");
            continue;
          }
          if (row.outcome !== "measured" && !formation) continue;
          const at = `${side}, trial ${found.repeats[side][i]} against clean`;
          try {
            for (const problem of compare(clean, row))
              faults.push(at + ": " + problem);
          } catch (error) {
            faults.push(at + ": " + String(error));
          }
        }
      }
    }

  const verdicts = cases.map((found, index): compareRows.IVerdict => {
    const faults = issues[index]!;
    try {
      const clean = controls?.[index];
      if (found.workload === "formations" && clean) {
        const reference = compareRows(workload, clean.base, clean.head, read);
        for (const problem of reference.faults)
          faults.push("clean formation control: " + problem);
      }
      const verdict = compareRows(workload, found.base, found.head, read);
      faults.push(...verdict.faults);
      return { status: faults.length ? "fault" : verdict.status, faults };
    } catch (error) {
      // A bad witness invalidates this comparison. Keep the later requests
      // available to diagnose the rest of the round.
      return { status: "fault", faults: [...faults, "comparison failed: " + String(error)] };
    }
  });
  const complete = !failed && (!controls || controls.length === cases.length) &&
    verdicts.every(({ status }) => status !== "fault");
  return cases.map((found, index) => {
    const verdict = verdicts[index]!;
    return {
      ...found,
      verdict,
      ...(complete && verdict.status === "equal"
        ? summarizeTrials(found.base, found.head)
        : { columns: {}, ratios: {} }),
    };
  });
}

/** The result of {@link compareTrials}. */
export declare namespace compareTrials {
  /** Matched input rows with the evidence supporting their comparison. */
  export interface ICompared extends groupCases.ICase, summarizeTrials.ISummary {
    readonly verdict: compareRows.IVerdict;
  }
}
