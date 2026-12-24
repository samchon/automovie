import type { ILooseRigid } from "./ILooseRigid";
import { readMomentum } from "./readMomentum";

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
  const [x, y, z]: readonly number[] = place.map(
    (value, axis) => value - state[axis],
  );
  const [u, v, w]: readonly number[] = [
    y * normal[2] - z * normal[1],
    z * normal[0] - x * normal[2],
    x * normal[1] - y * normal[0],
  ];
  const [xx, yy, zz, yz, zx, xy] = readMomentum(rigid, state, second).inertia;
  // The inverse of a symmetric matrix by its minors.
  const [a0, a1, a2, b1, b2, c2]: readonly number[] = [
    yy * zz - yz * yz,
    yz * zx - xy * zz,
    xy * yz - yy * zx,
    xx * zz - zx * zx,
    xy * zx - xx * yz,
    xx * yy - xy * xy,
  ];
  const whole: number = xx * a0 + xy * a1 + zx * a2;
  return 1 / rigid.mass +
    (u * (a0 * u +
    a1 * v +
    a2 * w) +
    v * (a1 * u +
    b1 * v +
    b2 * w) +
    w * (a2 * u +
    b2 * v +
    c2 * w)) / whole;
}
