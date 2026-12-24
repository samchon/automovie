import { STATE } from "../free-flight/STATE";
import { applyInertia } from "../free-flight/applyInertia";
import { turnInertia } from "../free-flight/turnInertia";
import { writeRoot } from "../free-flight/writeRoot";
import { writeAttitude } from "../influence/writeAttitude";
import type { ILooseRigid } from "./ILooseRigid";
import type { IRigidMomentum } from "./IRigidMomentum";
import { MOMENTA } from "./MOMENTA";

/**
 * Read the momentum of a rigid body and of the fluid that moves along with it.
 *
 * What is followed is this momentum and not a speed. So neither a change of the inertia nor
 * one of the fluid occurs as a force, and a body lighter than its fluid is no other case.
 *
 * @param state Its thirteen numbers about its centre of mass.
 * @reference Kanso, Marsden, Rowley and Melli-Huber, Locomotion of Articulated Bodies in a
 *   Perfect Fluid, Journal of Nonlinear Science 15, 2005.
 */
export function readMomentum(
  { shape, outside }: ILooseRigid,
  state: Float64Array,
  second: number,
): IRigidMomentum {
  const own: Float64Array = new Float64Array(15);
  const turn: Float64Array = new Float64Array(9);
  shape.read(second, own);
  writeAttitude(state[3], state[4], state[5], state[6], turn, 0);
  const inertia: Float64Array = turnInertia(own, 6, turn);
  const values: Float64Array = new Float64Array(MOMENTA);
  const turning: readonly number[] = applyInertia(
    inertia,
    state.subarray(10, STATE),
  );
  for (let row: number = 0; row < 3; ++row)
    values[row] =
      turning[row] + turn[3 *
      row] * own[12] + turn[3 * row +
      1] * own[13] + turn[3 * row +
      2] * own[14];
  const root: Float64Array = writeRoot(shape, second, state, 1);
  const arm: readonly [number, number, number] = [
    root[0] - state[0],
    root[1] - state[1],
    root[2] - state[2],
  ];
  if (!outside) return { values, inertia, arm, carried: null };

  const carried: Float64Array = new Float64Array(36);
  const flow: Float64Array = new Float64Array(6);
  outside.carried(second, root, carried);
  outside.driven(second, root, flow);
  for (let row: number = 0; row < 6; ++row)
    for (
    let column: number = 0;
    column < 6;
    ++column
  )
    flow[row] += carried[6 * row +
    column] * root[7 +
    column];
  const [x, y, z, u, v, w, a, b, c] = [root[0], root[1], root[2], ...flow];
  values.set(
    [u, v, w, a + y * w - z * v, b + z * u - x * w, c + x * v - y * u],
    3,
  );
  return { values, inertia, arm, carried };
}
