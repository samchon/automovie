import type { IEliminatedRows } from "./IEliminatedRows";
import type { IImpactSystem } from "./IImpactSystem";
import type { IJoinConflictState } from "./IJoinConflictState";
import type { IProjectedJoins } from "./IProjectedJoins";
import type { ISpareRow } from "./ISpareRow";
import { eliminateRows } from "./eliminateRows";
import { firstJoinConflict } from "./firstJoinConflict";

/**
 * Take the held rows out of a system, so that what is left moves only as they allow.
 *
 * @param free Number of the rows that are not held. The held ones follow them.
 * @param wanted Speed that each held row shall have.
 * @param resolved Elimination for these rows after any pivot changes. Without it the
 * held rows are eliminated here, and their spare rows are checked for conflicts.
 */
export function projectJoins(
  whole: IImpactSystem,
  free: number,
  wanted: Float64Array,
  resolved?: IJoinConflictState,
): IProjectedJoins {
  const { rows, inverse, speeds, scales } = whole;
  const size: number = rows.length;
  const held: number = size - free;
  if (held === 0) {
    return {
      system: { rows, inverse, speeds, scales },
      given: new Float64Array(0),
      answer: new Float64Array(0),
      conflict: null,
    };
  }
  const width: number = free + 1;
  const matrix: Float64Array = new Float64Array(held * held);
  const rights: Float64Array = new Float64Array(held * width);
  for (let row: number = 0; row < held; ++row) {
    const begin: number = (free + row) * size;
    rights[row * width] = wanted[row]! - speeds[free + row]!;
    for (let k: number = 0; k < free; ++k)
      rights[row * width + k + 1] = inverse[begin + k]!;
    const base: number = begin + free;
    const dst: number = row * held;
    for (let k: number = 0; k < held; ++k) matrix[dst + k] = inverse[base + k]!;
  }
  const { solution, spare }: IEliminatedRows = eliminateRows(
    matrix,
    rights,
    held,
    width,
  );
  const conflict: ISpareRow | null = resolved
    ? resolved.conflict
    : firstJoinConflict(spare, scales, free, wanted);

  const left: Float64Array = new Float64Array(free * free);
  const after: Float64Array = speeds.slice(0, free);
  const terms: Float64Array = scales.slice(0, free);
  for (let l: number = 0; l < free; ++l) {
    for (let k: number = 0; k < free; ++k)
      left[l * free + k] = inverse[l * size + k]!;
    for (let row: number = 0; row < held; ++row) {
      const gain: number = inverse[l * size + free + row]!;
      if (gain === 0) continue;
      const term: number = gain * solution[row * width]!;
      after[l] += term;
      terms[l] = Math.max(terms[l]!, Math.abs(term));
      for (let k: number = 0; k < free; ++k)
        left[l * free + k] -= gain * solution[row * width + k + 1]!;
    }
  }
  return {
    system: {
      rows: rows.slice(0, free),
      inverse: left,
      speeds: after,
      scales: terms,
    },
    given: Float64Array.from(
      { length: held },
      (_, row) => solution[row * width]!,
    ),
    answer: solution.filter((_, at) => at % width > 0),
    conflict,
  };
}
