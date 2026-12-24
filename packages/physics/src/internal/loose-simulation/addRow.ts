import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSystem } from "./ILooseSystem";
import { addMoves } from "./addMoves";
import { readGrips } from "./readGrips";

/**
 * Let a pull act along one direction between two sides, against its growth.
 *
 * The direction has six numbers in world axes: three for the way of a place and three for a
 * turn, which only rigid bodies have.
 *
 * @param grips How the place moves with the nodes of both sides, those of the second side
 *   with a negative share.
 * @param pull Newtons, or newton metres for a turn, that hold the two sides together.
 * @param stiffness Rise of the pull for each unit of the direction.
 * @param condition The unknown that is the pull, or `null` when the pull is known: its node,
 *   which of its numbers, how far the two sides are apart in the direction, and by how much
 *   they give way for each unit of the pull.
 */
export function addRow(
  system: ILooseSystem,
  grips: readonly ILooseGrip[],
  way: readonly number[],
  pull: number,
  stiffness: number,
  condition: { readonly node: number; readonly row: number; readonly miss: number; readonly give: number } | null,
): void {
  addMoves(system, readGrips(grips, way), pull, stiffness, condition);
}
