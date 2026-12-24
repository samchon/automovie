import type { ILooseLever } from "./ILooseLever";
import type { ILooseSweep } from "./ILooseSweep";
import { answersPush } from "./answersPush";
import { turnRigid } from "./turnRigid";

/**
 * Push both sides of a touch apart for a small step.
 *
 * @param force Newtons that the first side receives. The second one receives the opposite. A side that does not answer gets none.
 */
export function pushLever(
  sweep: ILooseSweep,
  lever: ILooseLever,
  force: readonly number[],
): void {
  const { points, shares, rigid, arm } = lever;
  const { length, places, lightness, forces, inerts, thrusts, moved } = sweep;
  const square: number = length * length;
  for (let k: number = 0; k < points.length; ++k) {
    if (!answersPush(lever, shares[k])) continue;
    for (let axis: number = 0; axis < 3; ++axis) {
      forces[3 * points[k] + axis] += shares[k] * force[axis];
      places[3 * points[k] +
        axis] +=
        square * lightness[points[k]] * shares[k] * force[axis];
    }
  }
  if (rigid < 0 || !answersPush(lever, -1)) return;
  const [x, y, z]: readonly number[] = force.map((value) => -value);
  const own: readonly number[] = [
    x,
    y,
    z,
    arm[1] * z - arm[2] * y,
    arm[2] * x - arm[0] * z,
    arm[0] * y - arm[1] * x,
  ];
  for (const [k, value] of turnRigid(inerts, rigid, own).entries()) {
    thrusts[6 * rigid + k] += own[k];
    moved[6 * rigid + k] += square * value;
  }
}
