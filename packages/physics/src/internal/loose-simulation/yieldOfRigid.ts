import type { ILooseRigid } from "./ILooseRigid";
import { prepareRigidYield } from "./prepareRigidYield";
import { yieldFromPrepared } from "./yieldFromPrepared";

/**
 * Tell how fast a place of a rigid body goes in one direction for each newton second that pushes it there
 * in that direction.
 *
 * A place off the centre gives way by a turn too, so less of the body resists there. What hangs on a body
 * by joints is left out, so for a link of a chain it is the link alone.
 *
 * @param state Thirteen numbers of the body.
 * @param place Where it is pushed.
 * @param normal Unit direction of the push.
 * @returns One over kilograms.
 */
export function yieldOfRigid(
  rigid: ILooseRigid,
  state: Float64Array,
  second: number,
  place: readonly number[],
  normal: readonly number[],
): number {
  return yieldFromPrepared(prepareRigidYield(rigid, state, second), place, normal);
}
