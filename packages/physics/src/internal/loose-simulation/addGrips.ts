import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSystem } from "./ILooseSystem";
import { addForce } from "./addForce";
import { addGripBlocks } from "./addGripBlocks";

/**
 * Let a force act at a place that several nodes move, with the rise of the force against the way.
 *
 * Each node gets the force by how the place moves with it. Both sides of a pair stand in one
 * list, the second one with a negative share, so the forces on both add up to nothing.
 *
 * @param stiffness The 3 by 3 rise of the force against the way of the place, or `null` for none.
 * @param pushed What gets the force, when that is not all that moves the place. The system is then lopsided.
 */
export function addGrips(
  system: ILooseSystem,
  grips: readonly ILooseGrip[],
  force: readonly number[],
  stiffness: readonly number[] | null,
  pushed: readonly ILooseGrip[] = grips,
): void {
  const { right, forces, elimination: { starts } } = system;
  for (const { node, point, share, arm } of pushed) {
    if (point >= 0) {
      addForce(forces, point, force, share);
      continue;
    }
    const at: number = starts[node];
    for (let axis: number = 0; axis < 3; ++axis)
      right[at +
      axis] += share * force[axis];
    const [x, y, z]: readonly number[] = arm!;
    right[at + 3] += share * (y * force[2] - z * force[1]);
    right[at + 4] += share * (z * force[0] - x * force[2]);
    right[at + 5] += share * (x * force[1] - y * force[0]);
  }
  if (stiffness) addGripBlocks(system, pushed, grips, stiffness);
}
