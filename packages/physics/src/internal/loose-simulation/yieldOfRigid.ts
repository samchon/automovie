import type { ILooseRigid } from "./ILooseRigid";
import { readMomentum } from "./readMomentum";

/** Precomputed inverse world inertia and centre of mass for one rigid body at one state. */
export interface IPreparedRigidYield {
  readonly invMass: number;
  readonly cx: number;
  readonly cy: number;
  readonly cz: number;
  readonly a0: number;
  readonly a1: number;
  readonly a2: number;
  readonly b1: number;
  readonly b2: number;
  readonly c2: number;
  readonly whole: number;
}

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

/** Evaluate directional inverse effective mass from a prepared rigid body's inverse inertia. */
export function yieldFromPrepared(
  prepared: IPreparedRigidYield,
  place: readonly number[],
  normal: readonly number[],
): number {
  const x: number = place[0]! - prepared.cx;
  const y: number = place[1]! - prepared.cy;
  const z: number = place[2]! - prepared.cz;
  const nx: number = normal[0]!;
  const ny: number = normal[1]!;
  const nz: number = normal[2]!;
  const u: number = y * nz - z * ny;
  const v: number = z * nx - x * nz;
  const w: number = x * ny - y * nx;
  const { invMass, a0, a1, a2, b1, b2, c2, whole } = prepared;
  return (
    invMass +
    (u * (a0 * u + a1 * v + a2 * w) +
      v * (a1 * u + b1 * v + b2 * w) +
      w * (a2 * u + b2 * v + c2 * w)) /
      whole
  );
}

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
