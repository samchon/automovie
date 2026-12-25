import { STATE } from "../free-flight/STATE";
import type { ILooseState } from "./ILooseState";
import { multiplyTurns } from "./multiplyTurns";

/**
 * Write the speeds that rigid bodies have when they are at their present places.
 *
 * Both the place and the four numbers of the attitude follow one formula that looks back
 * over two steps, so the turning speed is of the same order as the speed.
 *
 * @param states Thirteen numbers for each rigid body. The last six are written.
 * @param near Share of the state at the begin of the step.
 * @param far Share of the one before it.
 * @param reach Seconds that turn what is left into a rate.
 */
export function writeRigidSpeeds(
  states: Float64Array,
  { rigids, rigidsBefore }: ILooseState,
  near: number,
  far: number,
  reach: number,
): void {
  for (let at: number = 0; at < states.length; at += STATE) {
    for (let axis: number = 0; axis < 3; ++axis)
      states[at +
        7 +
        axis] =
        (states[at +
        axis] -
        near * rigids[at +
        axis] -
        far * rigidsBefore[at +
        axis]) / reach;
    // Both signs of a quaternion are one attitude.
    const side: number = [3, 4, 5, 6].reduce((sum, k) => sum + rigids[at + k] * rigidsBefore[at + k], 0) < 0
      ? -1
      : 1;
    const rate: readonly number[] = [3, 4, 5, 6].map(
      (k) => (states[at + k] - near * rigids[at + k] - side * far * rigidsBefore[at + k]) / reach,
    );
    const turning: readonly number[] = multiplyTurns(rate, [
      -states[at + 3],
      -states[at + 4],
      -states[at + 5],
      states[at + 6],
    ]);
    for (let axis: number = 0; axis < 3; ++axis)
      states[at +
      10 +
      axis] = 2 * turning[axis];
  }
}
