import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Require the hands to reach a wall's top from the first wall step.
 *
 * @param worldHeight The top's height in world metres.
 * @param floor The floor's height in world metres.
 * @param measure The body's heights and arm lengths in metres.
 * @param first The first wall step's toe height in multiples of hip height.
 * @param id The top's affordance id for the refusal.
 * @throws {AutoMovieMotionHumanRefusal} When the top is beyond reach.
 */
export function admitWallTop(
  worldHeight: number,
  floor: number,
  measure: Pick<
    IAutoMovieMotionHumanBody["measure"],
    "hipHeight" | "shoulderHeight" | "upperArm" | "forearm"
  >,
  first: number,
  id: string,
): void {
  const reach: number =
    first * measure.hipHeight +
    measure.shoulderHeight +
    measure.upperArm +
    measure.forearm;
  if (worldHeight > floor + reach)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "top",
      value: id,
      feasible: { kind: "range", minimum: 0, maximum: reach, unit: "m" },
      reason: `the wall's top is ${(worldHeight - floor - reach).toFixed(3)} m beyond the hands' reach from the wall step`,
      fix: "run at a lower wall",
    });
}
