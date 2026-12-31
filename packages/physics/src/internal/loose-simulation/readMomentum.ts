import { STATE } from "../free-flight/STATE";
import { applyInertia } from "../free-flight/applyInertia";
import { turnInertia } from "../free-flight/turnInertia";
import { writeAttitude } from "../influence/writeAttitude";
import type { ILooseRigid } from "./ILooseRigid";
import type { IRigidMomentum } from "./IRigidMomentum";
import { MOMENTA } from "./MOMENTA";

/**
 * Read the momentum of a rigid body.
 *
 * What is followed is this momentum and not a speed, so a change of the inertia does not occur
 * as a force.
 *
 * @param state Its thirteen numbers about its centre of mass.
 * @param scratch Optional 27 numbers. The returned momentum occupies its last three until the next read.
 */
export function readMomentum(
  { shape }: Pick<ILooseRigid, "shape">,
  state: Float64Array,
  second: number,
  scratch?: Float64Array,
): IRigidMomentum {
  const own: Float64Array = scratch ? scratch.subarray(0, 15) : new Float64Array(15);
  const turn: Float64Array = scratch ? scratch.subarray(15, 24) : new Float64Array(9);
  shape.read(second, own);
  writeAttitude(state[3], state[4], state[5], state[6], turn, 0);
  const inertia: Float64Array = turnInertia(own, 6, turn);
  const values: Float64Array = scratch ? scratch.subarray(24, 24 + MOMENTA) : new Float64Array(MOMENTA);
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
  return { values, inertia };
}
