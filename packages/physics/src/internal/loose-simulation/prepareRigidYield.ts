import type { ILooseRigid } from "./ILooseRigid";
import type { IPreparedRigidYield } from "./IPreparedRigidYield";
import { readMomentum } from "./readMomentum";

/**
 * Rotate and invert a rigid body's inertia tensor once for a given state and second
 * so all contacts on that body reuse the inverse inertia instead of re-inverting per contact.
 */
export function prepareRigidYield(
  rigid: ILooseRigid,
  state: Float64Array,
  second: number,
): IPreparedRigidYield {
  const inertia: Float64Array = readMomentum(rigid, state, second).inertia;
  const xx: number = inertia[0]!;
  const yy: number = inertia[1]!;
  const zz: number = inertia[2]!;
  const yz: number = inertia[3]!;
  const zx: number = inertia[4]!;
  const xy: number = inertia[5]!;
  // The inverse of a symmetric matrix by its minors.
  const a0: number = yy * zz - yz * yz;
  const a1: number = yz * zx - xy * zz;
  const a2: number = xy * yz - yy * zx;
  const b1: number = xx * zz - zx * zx;
  const b2: number = xy * zx - xx * yz;
  const c2: number = xx * yy - xy * xy;
  return {
    invMass: 1 / rigid.mass,
    cx: state[0]!,
    cy: state[1]!,
    cz: state[2]!,
    a0,
    a1,
    a2,
    b1,
    b2,
    c2,
    whole: xx * a0 + xy * a1 + zx * a2,
  };
}
