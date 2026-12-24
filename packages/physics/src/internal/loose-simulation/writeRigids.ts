import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import type { IRigidMomentum } from "./IRigidMomentum";
import { MOMENTA } from "./MOMENTA";
import { addBlock } from "./addBlock";
import { readMomentum } from "./readMomentum";

/**
 * Write weight, outside forces and what the change of the momentum of rigid bodies needs.
 *
 * The change of the outside forces and of the inertia with the place is left out of the
 * system. That changes the number of rounds and not the answer.
 *
 * @param outside Forces beside weight on each of them.
 * @param states Thirteen numbers for each rigid body at the present places, speeds too.
 * @param from The state at the begin of the step.
 * @param near Share of it in what lies behind.
 * @param far Share of the state before it.
 * @param reach Seconds that turn what is left into a rate.
 * @param kicks Newton seconds and newton metre seconds about each root that the step takes in.
 * @param second The end of the step, just before it when something jumps there.
 */
export function writeRigids(
  { props: { gravity }, rigids }: ILooseCase,
  system: ILooseSystem,
  outside: ILooseSpan["outside"],
  states: Float64Array,
  from: ILooseState,
  near: number,
  far: number,
  reach: number,
  kicks: Float64Array,
  second: number,
): void {
  const { right, elimination: { starts } } = system;
  const pull: readonly number[] = [gravity.x, gravity.y, gravity.z];
  for (const [number, rigid] of rigids.entries()) {
    const { mass, shape } = rigid;
    const acting = outside[number];
    rigid.watch?.(states, from.places);
    const node: number = system.rigids[number];
    const to: number = starts[node];
    const at: number = STATE * number;
    const state: Float64Array = states.subarray(at, at + STATE);
    const { values, inertia, arm }: IRigidMomentum = readMomentum(
      rigid,
      state,
      second,
    );
    const change: readonly number[] = [...values].map((value, k) =>
      (value - near * from.momenta[MOMENTA * number + k] - far * from.momentaBefore[MOMENTA * number + k]) / reach);
    for (let axis: number = 0; axis < 3; ++axis) {
      const drive: number = near * from.rigids[at +
        7 +
        axis] +
        far * from.rigidsBefore[at +
        7 +
        axis];
      right[to +
        axis] +=
        mass * (pull[axis] -
        (state[7 +
        axis] -
        drive) / reach);
      right[to + 3 + axis] -= change[axis];
    }
    if (acting) {
      const force: Float64Array = new Float64Array(6);
      acting.read(second, writeRoot(shape, second, state, 1), force);
      const [x, y, z] = arm;
      const [u, v, w, a, b, c] = force.map(
        (value, k) => value + kicks[6 * number + k] / reach,
      );
      for (
        const [k, value] of
        [u, v, w, a + y * w - z * v, b + z * u - x * w, c + x * v - y * u].entries()
      )
        right[to +
        k] +=
        value;
    }

    const block: Float64Array = new Float64Array(36);
    for (const k of [0, 7, 14]) block[k] = mass;
    const [xx, yy, zz, yz, zx, xy] = inertia;
    for (const [k, value] of [xx, xy, zx, xy, yy, yz, zx, yz, zz].entries())
      block[6 * (3 +
      Math.floor(k / 3)) +
      3 +
      (k %
      3)] =
      value;
    addBlock(system, node, node, block, 1 / (reach * reach));
  }
}
