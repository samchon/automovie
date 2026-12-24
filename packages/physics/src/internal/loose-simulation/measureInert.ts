import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";
import { yieldOfRigid } from "./yieldOfRigid";

/**
 * Measure which mass a push between two bodies has to move along its direction.
 *
 * What is led does not give way, and neither does a side that does not answer the touch.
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
): number {
  let gives: number = 0;
  for (const [side, solid] of [a, b].entries()) {
    const { rigid } = solids[solid];
    if (rigid >= 0 && side !== still)
      gives +=
        yieldOfRigid(rigids[rigid], states.subarray(STATE * rigid, STATE * (rigid + 1)), second, place, normal);
  }
  return 1 / gives;
}
