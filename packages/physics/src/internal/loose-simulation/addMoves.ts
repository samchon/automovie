import type { ILooseSystem } from "./ILooseSystem";
import { addDiagonal } from "./addDiagonal";

/**
 * Let a pull act against the growth of one number that several nodes move.
 *
 * @param moves How it grows with each node. A node may stand in the list more than once.
 * @param pull The present pull.
 * @param stiffness Rise of the pull for each unit of the number.
 * @param condition The unknown that is the pull, or `null` when the pull is known: its node, which of
 *   its numbers, how far the number is from where it shall be, and by how much it gives way for each
 *   unit of the pull.
 * @param pushed What the pull acts on, when that is not all that moves the number. The system is
 *   then lopsided, as friction makes it too.
 */
export function addMoves(
  system: ILooseSystem,
  moves: readonly IMoved[],
  pull: number,
  stiffness: number,
  condition: { readonly node: number; readonly row: number; readonly miss: number; readonly give: number } | null,
  pushed: readonly IMoved[] = moves,
): void {
  const { right, forces, values, elimination: { starts, sizes, offsets } } = system;
  for (const { node, point, numbers } of pushed)
    for (const [k, value] of numbers.entries())
      if (point >= 0) forces[3 * point + k] -= pull * value;
      else right[starts[node] + k] -= pull * value;
  if (stiffness !== 0)
    for (const { node: one, numbers: rows } of pushed) {
      if (one < 0) continue;
      for (const { node: other, numbers: columns } of moves) {
        if (other < 0) continue;
        let at: number = offsets.get(one * sizes.length + other)!;
        for (const value of rows)
          for (const more of columns)
            values[at++] +=
            stiffness * (value *
            more);
      }
    }
  if (!condition) return;
  const { node, row, miss, give } = condition;
  const size: number = sizes[node];
  right[starts[node] + row] -= miss - give * pull;
  addDiagonal(system, node, row, -give);
  // The pull is one unknown of its node, so it fills one row and one column alone.
  for (const { node: one, numbers } of moves) {
    if (one < 0) continue;
    const at: number = offsets.get(node * sizes.length + one)! +
      row * numbers.length;
    for (const [k, value] of numbers.entries()) values[at + k] += value;
  }
  for (const { node: one, numbers } of pushed) {
    if (one < 0) continue;
    const at: number = offsets.get(one * sizes.length + node)! + row;
    for (const [k, value] of numbers.entries()) values[at + size * k] += value;
  }
}

/** How a number that a pull works on grows with one node of the system. */
interface IMoved {
  /** Number of the node, or -1 for a point that is led. */
  readonly node: number;

  /** Number of the point, or -1 for a rigid body. */
  readonly point: number;

  /** Its change for each number of the node. */
  readonly numbers: readonly number[];
}
