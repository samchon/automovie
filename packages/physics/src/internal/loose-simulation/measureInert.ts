import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";
import type { IPreparedRigidYield } from "./IPreparedRigidYield";
import { prepareRigidYield } from "./prepareRigidYield";
import { yieldFromPrepared } from "./yieldFromPrepared";

/**
 * Measure which mass a push between two bodies has to move along its direction.
 *
 * What is led does not give way, and neither does a side that does not answer the touch.
 * When `yieldCache` is provided, each rigid body's world inertia is rotated and inverted
 * once across all contacts in the step.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param place Where they push each other.
 * @param normal Unit direction of the push.
 * @returns Kilograms.
 */
export function measureInert(
  { solids, rigids }: Pick<ILooseCase, "solids" | "rigids">,
  { a, b, rule: { still } }: ILooseMeet,
  states: Float64Array,
  second: number,
  place: readonly number[],
  normal: readonly number[],
  yieldCache?: Map<number, IPreparedRigidYield>,
): number {
  let gives: number = 0;
  for (let side: number = 0; side < 2; ++side) {
    const solid: number = side === 0 ? a : b;
    const { rigid } = solids[solid]!;
    if (rigid >= 0 && side !== still) {
      let prepared: IPreparedRigidYield | undefined = yieldCache?.get(rigid);
      if (prepared === undefined) {
        prepared = prepareRigidYield(
          rigids[rigid]!,
          states.subarray(STATE * rigid, STATE * (rigid + 1)),
          second,
        );
        yieldCache?.set(rigid, prepared);
      }
      gives += yieldFromPrepared(prepared, place, normal);
    }
  }
  return 1 / gives;
}
