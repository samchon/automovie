import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanClimbStairs,
} from "@automovie/interface";

import type { IClimbStairsPrintsStep } from "./IClimbStairsPrintsStep";

/**
 * The step schedule: one foot per tread alternating from the lead, then the
 * trailing foot joins it on the last; or both feet on each tread, lead
 * first.
 * Parameter pattern: The stepping pattern.
 * Parameter count: The treads.
 * Parameter lead: The foot that steps first.
 * Returns: The steps in order.
 */
export function climbStairsPrintsSchedule(
  pattern: NonNullable<IAutoMovieMotionHumanClimbStairs.IParams["pattern"]>,
  count: number,
  lead: AutoMovieHumanSide,
): IClimbStairsPrintsStep[] {
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const steps: IClimbStairsPrintsStep[] = [];
  if (pattern === "stepOverStep") {
    for (let i: number = 1; i <= count; i++)
      steps.push({ side: i % 2 === 1 ? lead : trail, level: i });
    steps.push({ side: count % 2 === 1 ? trail : lead, level: count });
  } else
    for (let i: number = 1; i <= count; i++)
      steps.push({ side: lead, level: i }, { side: trail, level: i });
  return steps;
}
