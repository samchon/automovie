import type { IEliminatedRows } from "./IEliminatedRows";
import type { IImpactSystem } from "./IImpactSystem";
import type { IJoinConflictState } from "./IJoinConflictState";
import type { ISpareRow } from "./ISpareRow";
import { eliminateRows } from "./eliminateRows";
import { firstJoinConflict } from "./firstJoinConflict";

/**
 * Check held rows for conflicts using only the single right-hand-side column
 * (`wanted - speeds`), avoiding both the `free` extra RHS columns and the
 * `O(free^2 * held)` Schur complement until all conflicts have been dropped.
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
  const { spare }: IEliminatedRows = eliminateRows(
    matrix,
    rights,
    held,
    1,
    pivoted,
  );
  const kept: ISpareRow[] = [...spare];
  return {
    spare: kept,
    pivoted,
    conflict: firstJoinConflict(kept, scales, free, wanted),
  };
}
