import type { IHumanKnot } from "./IHumanKnot";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import { prepareHumanKnotTrajectory } from "./prepareHumanKnotTrajectory";

/**
 * The shared knot trajectory through the knots at their own times.
 */
export function prepareHumanSeededKnotsJoin(
  times: readonly number[],
  values: readonly (readonly number[])[],
): IPrepareHumanKnotTrajectoryTrajectory {
  return prepareHumanKnotTrajectory(
    values.map(
      (position: readonly number[]): IHumanKnot => ({
        position: [...position],
        dwell: 0,
      }),
    ),
    { kind: "fixed", times: [...times] },
  );
}
