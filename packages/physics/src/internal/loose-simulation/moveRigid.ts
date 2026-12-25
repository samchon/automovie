import { STATE } from "../free-flight/STATE";
import { multiplyTurns } from "./multiplyTurns";
import { turnAbout } from "./turnAbout";

/**
 * Move a rigid body by a way and a turn about its centre of mass.
 *
 * @param states Thirteen numbers for each rigid body. Its place and attitude are written.
 * @param move Three metres, then three radians, both in the axes of the world.
 */
export function moveRigid(
  states: Float64Array,
  number: number,
  move: ArrayLike<number>,
): void {
  const at: number = STATE * number;
  for (let axis: number = 0; axis < 3; ++axis) states[at + axis] += move[axis];
  const turned: readonly number[] = multiplyTurns(
    turnAbout(move[3], move[4], move[5]),
    states.subarray(at + 3, at + 7),
  );
  const size: number = Math.sqrt(
    turned.reduce((sum, one) => sum + one * one, 0),
  );
  for (const [k, one] of turned.entries()) states[at + 3 + k] = one / size;
}
