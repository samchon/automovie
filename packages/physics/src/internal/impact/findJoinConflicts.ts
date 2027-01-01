import type { IEliminatedRows } from "./IEliminatedRows";
import type { IImpactSystem } from "./IImpactSystem";
import type { IJoinConflictState } from "./IJoinConflictState";
import type { ISpareRow } from "./ISpareRow";
import { eliminateRows } from "./eliminateRows";
import { firstJoinConflict } from "./firstJoinConflict";

/**
 * Eliminate the held rows once for the requested speeds.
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
  if (held === 0) return { spare: [], pivoted, conflict: null };
  const matrix: Float64Array = new Float64Array(held * held);
  const rights: Float64Array = new Float64Array(held);
  for (let row: number = 0; row < held; ++row) {
    rights[row] = wanted[row]! - speeds[free + row]!;
    const base: number = (free + row) * size + free;
    const dst: number = row * held;
    for (let k: number = 0; k < held; ++k) matrix[dst + k] = inverse[base + k]!;
  }
  const factor: IEliminatedRows = eliminateRows(
    matrix,
    rights,
    held,
    1,
    pivoted,
  );
  const kept: ISpareRow[] = [...factor.spare];
  return {
    factor,
    spare: kept,
    pivoted,
    conflict: firstJoinConflict(kept, scales, free, wanted),
  };
}
