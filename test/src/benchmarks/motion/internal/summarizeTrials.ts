import type { IMotionRow } from "../IMotionRow.ts";
import { numbersOf } from "./numbersOf.ts";

/**
 * Describe matched requests after the consumer has checked their outputs.
 * Keep a distribution even for a sparse metric, but pair a ratio only when
 * every repeat supplies both numbers. Zero work on the newer side is valid.
 */
export function summarizeTrials(
  base: readonly IMotionRow[],
  head: readonly IMotionRow[],
): summarizeTrials.ISummary {
  const before = base.map(numbersOf);
  const after = head.map(numbersOf);
  const names = new Set<string>();
  for (const row of [...before, ...after])
    for (const name of row.keys()) names.add(name);

  const columns: [string, summarizeTrials.IColumn][] = [];
  const ratios: [string, summarizeTrials.IStats][] = [];
  for (const name of names) {
    const left = valuesOf(before, name);
    const right = valuesOf(after, name);
    columns.push([name, {
      ...(left.length && { base: distribution(left) }),
      ...(right.length && { head: distribution(right) }),
    }]);
    if (
      !left.length || left.length !== right.length ||
      left.length !== base.length || right.length !== head.length ||
      left.some((value) => value <= 0) || right.some((value) => value < 0)
    ) continue;
    const paired = right.map((value, i) => value / left[i]!);
    if (paired.every(Number.isFinite)) ratios.push([name, distribution(paired)]);
  }
  return { columns: Object.fromEntries(columns), ratios: Object.fromEntries(ratios) };
}

function valuesOf(rows: readonly ReadonlyMap<string, number>[], name: string): number[] {
  const values: number[] = [];
  for (const row of rows) {
    const value = row.get(name);
    if (value !== undefined && Number.isFinite(value)) values.push(value);
  }
  return values;
}

/** Sort a copy so each ratio still pairs the same two repeats. */
function distribution(values: readonly number[]): summarizeTrials.IStats {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 1
    ? sorted[middle]!
    : sorted[middle - 1]! / 2 + sorted[middle]! / 2;
  return { samples: sorted.length, median, least: sorted[0]!, most: sorted.at(-1)! };
}

/** The result of {@link summarizeTrials}. */
export declare namespace summarizeTrials {
  /** The observed range, including the slowest request for each delay. */
  export interface IStats {
    readonly samples: number;
    readonly median: number;
    readonly least: number;
    readonly most: number;
  }

  /** A missing metric has no distribution on that side. */
  export interface IColumn {
    readonly base?: IStats;
    readonly head?: IStats;
  }

  /** Values and matched head over base ratios, keyed by row field. */
  export interface ISummary {
    readonly columns: Readonly<Record<string, IColumn>>;
    readonly ratios: Readonly<Record<string, IStats>>;
  }
}
