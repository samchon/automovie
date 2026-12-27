import { STATE } from "../free-flight/STATE";
import type { ILooseState } from "./ILooseState";
import { multiplyTurns } from "./multiplyTurns";

/**
 * Write the speeds that rigid bodies have when they are at their present places.
 *
 * Both the place and the four numbers of the attitude follow one formula that looks back
 * over two steps, so the turning speed is of the same order as the speed.
 * The two backward weights from the variable-step formula in stepLoose sum to one.
 * Weight the two displacements from the current state so that a common origin
 * cancels before multiplication, even on a very short step.
 *
 * @param states Thirteen numbers for each rigid body. The last six are written.
 * @param near Share of the state at the begin of the step.
 * @param far Share of the one before it.
 * @param reach Seconds that turn what is left into a rate.
 * @param length Actual elapsed seconds before weighting the two steps.
 */
export function writeRigidSpeeds(
  states: Float64Array,
  { rigids, rigidsBefore, step }: ILooseState,
  near: number,
  far: number,
  reach: number,
  length: number,
  trapezoidal: boolean = false,
): void {
  if (trapezoidal) {
    for (let at: number = 0; at < states.length; at += STATE) {
      for (let axis: number = 0; axis < 3; ++axis)
        states[at + 7 + axis] =
          (states[at +
            axis]! -
            rigids[at +
            axis]!) / reach - rigids[at +
            7 +
            axis]!;
      const q0x: number = rigids[at + 3]!;
      const q0y: number = rigids[at + 4]!;
      const q0z: number = rigids[at + 5]!;
      const q0w: number = rigids[at + 6]!;
      const q1x: number = states[at + 3]!;
      const q1y: number = states[at + 4]!;
      const q1z: number = states[at + 5]!;
      const q1w: number = states[at + 6]!;
      const side: number =
        q1x * q0x + q1y * q0y + q1z * q0z + q1w * q0w < 0 ? -1 : 1;
      const qdot0: readonly [number, number, number, number] = multiplyTurns(
        [rigids[at + 10]!, rigids[at + 11]!, rigids[at + 12]!, 0],
        [q0x, q0y, q0z, q0w],
      );
      const rate: readonly [number, number, number, number] = [
        (q1x - side * q0x) / reach - 0.5 * side * qdot0[0],
        (q1y - side * q0y) / reach - 0.5 * side * qdot0[1],
        (q1z - side * q0z) / reach - 0.5 * side * qdot0[2],
        (q1w - side * q0w) / reach - 0.5 * side * qdot0[3],
      ];
      const turning: readonly [number, number, number, number] = multiplyTurns(
        rate,
        [-q1x, -q1y, -q1z, q1w],
      );
      states[at + 10] = 2 * turning[0];
      states[at + 11] = 2 * turning[1];
      states[at + 12] = 2 * turning[2];
    }
    return;
  }
  // Variable-step BDF2 is the last secant plus h/(h+k) times
  // its change from the preceding secant. A uniform translation
  // then has zero correction even when the step ratio is rounded.
  const share = far === 0 ? 0 : length / (length + step);
  for (let at: number = 0; at < states.length; at += STATE) {
    for (let axis: number = 0; axis < 3; ++axis) {
      const index = at + axis;
      const speed = (states[index]! - rigids[index]!) / length;
      const previous = share === 0 ? speed : (rigids[index]! - rigidsBefore[index]!) / step;
      states[at + 7 + axis] = speed === previous ? speed : speed + share * (speed - previous);
    }
    // Both signs of a quaternion are one attitude.
    const dot: number =
      rigids[at + 3]! * rigidsBefore[at + 3]! +
      rigids[at + 4]! * rigidsBefore[at + 4]! +
      rigids[at + 5]! * rigidsBefore[at + 5]! +
      rigids[at + 6]! * rigidsBefore[at + 6]!;
    const side: number = dot < 0 ? -1 : 1;
    const rate: readonly [number, number, number, number] = [
      rateAt(at + 3, side),
      rateAt(at + 4, side),
      rateAt(at + 5, side),
      rateAt(at + 6, side),
    ];
    const turning: readonly [number, number, number, number] = multiplyTurns(
      rate,
      [-states[at + 3]!, -states[at + 4]!, -states[at + 5]!, states[at + 6]!],
    );
    states[at + 10] = 2 * turning[0];
    states[at + 11] = 2 * turning[1];
    states[at + 12] = 2 * turning[2];
  }

  function rateAt(index: number, side: number): number {
    const current: number = states[index]!;
    return (near * (current - rigids[index]!) +
      far * (current - side * rigidsBefore[index]!)) / reach;
  }
}
