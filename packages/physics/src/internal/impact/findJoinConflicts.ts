import type { IEliminatedRows } from "./IEliminatedRows";
import type { IImpactSystem } from "./IImpactSystem";
import type { IJoinConflictState } from "./IJoinConflictState";
import type { ISpareRow } from "./ISpareRow";
import { eliminateRows } from "./eliminateRows";
import { firstJoinConflict } from "./firstJoinConflict";

/**
 * Eliminate the held rows once for the requested speeds and the response to each free row.
 * Only the first column decides conflicts. Keep the responses for projection and defer
 * the Schur complement until the last conflict has been resolved.
 */
export function findJoinConflicts(
  { rows, inverse, speeds, scales }: IImpactSystem,
  free: number,
  wanted: Float64Array,
): IJoinConflictState {
  const size: number = rows.length;
  const held: number = size - free;
  const pivoted: Uint8Array = new Uint8Array(held);
  if (held === 0) return { solution: new Float64Array(0), spare: [], pivoted, conflict: null };
  const matrix: Float64Array = new Float64Array(held * held);
  const width = free + 1;
  const rights: Float64Array = new Float64Array(held * width);
  for (let row: number = 0; row < held; ++row) {
    const begin = (free + row) * size;
    rights[row * width] = wanted[row]! - speeds[free + row]!;
    for (let k = 0; k < free; ++k)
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
    pivoted,
  );
  const kept: ISpareRow[] = [...spare];
  return {
    solution,
    spare: kept,
    pivoted,
    conflict: firstJoinConflict(kept, scales, free, wanted),
  };
}
