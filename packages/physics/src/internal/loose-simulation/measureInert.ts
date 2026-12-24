import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";
import { readMomentum } from "./readMomentum";

/**
 * Measure which mass a push between two bodies has to move along its direction.
 *
 * A place off the centre gives way by a turn too, so less of the body resists there. What is led
 * does not give way. What hangs on a body by joints is left out, so for a link of a chain the
 * mass is that of the link alone.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param place Where they push each other.
 * @param normal Unit direction of the push.
 * @returns Kilograms.
 */
export function measureInert(
  { solids, rigids }: Pick<ILooseCase, "solids" | "rigids">,
  { a, b }: ILooseMeet,
  states: Float64Array,
  second: number,
  place: readonly number[],
  normal: readonly number[],
): number {
  let gives: number = 0;
  for (const solid of [a, b]) {
    const { rigid } = solids[solid];
    if (rigid < 0) continue;
    const state: Float64Array = states.subarray(STATE * rigid, STATE * (rigid + 1));
    const [x, y, z]: readonly number[] = place.map((value, axis) => value - state[axis]);
    const [u, v, w]: readonly number[] = [y * normal[2] - z * normal[1], z * normal[0] - x * normal[2], x * normal[1] - y * normal[0]];
    const [xx, yy, zz, yz, zx, xy] = readMomentum(rigids[rigid], state, second).inertia;
    // The inverse of a symmetric matrix by its minors.
    const [a0, a1, a2, b1, b2, c2]: readonly number[] = [yy * zz - yz * yz, yz * zx - xy * zz, xy * yz - yy * zx, xx * zz - zx * zx, xy * zx - xx * yz, xx * yy - xy * xy];
    const whole: number = xx * a0 + xy * a1 + zx * a2;
    gives += 1 / rigids[rigid].mass + (u * (a0 * u + a1 * v + a2 * w) + v * (a1 * u + b1 * v + b2 * w) + w * (a2 * u + b2 * v + c2 * w)) / whole;
  }
  return 1 / gives;
}
