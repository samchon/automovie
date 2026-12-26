import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import type { ILooseRigid } from "./ILooseRigid";

/**
 * Write the root of each rigid body at one state, thirteen numbers each.
 *
 * Whoever reads one state several times writes its roots once and hands them on.
 *
 * @param states Thirteen numbers for each rigid body, about its centre of mass.
 * @param known The roots of the same states at another second. A body that keeps its shape has the same one here.
 */
export function writeRoots(
  rigids: readonly Pick<ILooseRigid, "shape">[],
  states: Float64Array,
  second: number,
  known: readonly Float64Array[] | null = null,
): readonly Float64Array[] {
  return rigids.map(({ shape }, rigid) =>
    (known !== null && shape.firm
      ? known[rigid]!
      : writeRoot(shape, second, states.subarray(STATE * rigid, STATE * (rigid + 1)), 1)),
  );
}
