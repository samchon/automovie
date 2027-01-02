import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import type { planInputs } from "./planInputs.ts";

/** Match the runner's rows to the declared inputs, including cases neither version reports. */
export function groupCases(
  workload: string,
  plans: readonly planInputs.IPlan[],
  trials: readonly groupCases.ITrial[],
  repeats: number,
  requiredCounts: readonly string[] = [],
): groupCases.ICase[] {
  const cases = new Map<string, groupCases.ICase>();
  const enter = (
    input: IMotionWorkload.IInput,
    label: string | undefined,
    expected: boolean,
  ): groupCases.ICase => {
    const names = Object.keys(input).sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
    const key = JSON.stringify([
      names.map((name) => [name, input[name]]),
      label,
    ]);
    const known = cases.get(key);
    if (known) {
      if (expected) known.faults.push("duplicate requested case");
      return known;
    }
    const found: groupCases.ICase = {
      workload,
      label: [...Object.values(input), ...(label === undefined ? [] : [label])].join(
        " / ",
      ),
      base: [],
      head: [],
      repeats: { base: [], head: [] },
      faults: expected ? [] : ["unexpected case"],
    };
    cases.set(key, found);
    return found;
  };
  for (const { input, labels } of plans)
    for (const label of labels) enter(input, label, true);
  const order = [...cases.values()];
  for (
    const { version, rows, repeat } of
    [...trials].sort((a, b) => a.repeat - b.repeat)
  )
    for (const [index, row] of rows.entries()) {
      const found = enter(row.input, row.case, false);
      if (!Number.isSafeInteger(repeat) || repeat < 1 || repeat > repeats)
        found.faults.push(`${version}, unexpected trial ${repeat}`);
      for (const name of requiredCounts) {
        const value = row.work?.[name];
        if (!row.work || !Object.hasOwn(row.work, name) || value === undefined ||
            !Number.isSafeInteger(value) || value <= 0)
          found.faults.push(`${version}, trial ${repeat} has no positive count for ${name}` +
            (row.work && Object.hasOwn(row.work, name) ? ` (reported ${value})` : " (absent)"));
      }
      if (row.workload !== workload || order[index] !== found)
        found.faults.push(`${version}, trial ${repeat} has an unexpected row at ${index + 1}`);
      found[version].push(row);
      found.repeats[version].push(repeat);
    }
  for (const found of cases.values())
    for (const side of ["base", "head"] as const) {
      const counts = new Map<number, number>();
      for (const repeat of found.repeats[side])
        counts.set(repeat, (counts.get(repeat) ?? 0) + 1);
      for (let trial = 1; trial <= repeats; ++trial)
        if (counts.get(trial) !== 1)
          found.faults.push(`${side}, trial ${trial} reported the case ${counts.get(trial) ?? 0} times`);
    }
  return [...cases.values()];
}

/** The rows and completeness of the comparison. */
export declare namespace groupCases {
  /** One process of the runner. */
  export interface ITrial {
    readonly version: "base" | "head";
    readonly repeat: number;
    readonly rows: readonly IMotionRow[];
  }

  /** One case over every trial. */
  export interface ICase {
    readonly workload: string;
    readonly label: string;
    readonly base: IMotionRow[];
    readonly head: IMotionRow[];
    readonly repeats: Record<ITrial["version"], number[]>;
    readonly faults: string[];
  }
}
