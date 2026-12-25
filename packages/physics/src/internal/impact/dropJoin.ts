import type { IImpactShare } from "./IImpactShare";
import type { IImpactSystem } from "./IImpactSystem";

/**
 * Leave a held row out of a system, so that nothing holds this direction.
 *
 * The rows, the system and the goal change in place, and no number of another row does.
 */
export function dropJoin(
  rows: (readonly IImpactShare[])[],
  { inverse, speeds, scales }: IImpactSystem,
  goals: Float64Array,
  held: number,
): void {
  const size: number = rows.length;
  const row: number = size - goals.length + held;
  rows[row] = [];
  goals[held] = 0;
  speeds[row] = 0;
  scales[row] = 0;
  for (let k: number = 0; k < size; ++k) {
    inverse[row * size + k] = 0;
    inverse[k * size + row] = 0;
  }
}
