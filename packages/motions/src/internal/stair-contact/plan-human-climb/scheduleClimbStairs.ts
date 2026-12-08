import type { IAutoMovieMotionClockInstant } from "@automovie/interface";

import { type IClimbStairsPrintsMove } from "../IClimbStairsPrintsMove";
import { type IClimbStairsPrintsStep } from "../IClimbStairsPrintsStep";
import type { IClimbStairsSchedule } from "./IClimbStairsSchedule";
import type { IClimbStairsStepValues } from "./IClimbStairsStepValues";

/**
 * The steps over the time to the arrival, seconds, shared in their relative
 * durations.
 */
export function scheduleClimbStairs(
  steps: readonly IClimbStairsPrintsStep[],
  values: Pick<IClimbStairsStepValues, "durations" | "swing">,
  arrival: number,
  duration: number,
): IClimbStairsSchedule {
  const weights: readonly number[] = values.durations;
  const total: number = weights.reduce(
    (a: number, b: number): number => a + b,
    0,
  );
  const moves: IClimbStairsPrintsMove[] = [];
  const instants: IAutoMovieMotionClockInstant[] = [];
  let landed: number = 0;
  for (const [j, step] of steps.entries()) {
    const period: number = (arrival * weights[j]!) / total;
    landed = j === steps.length - 1 ? arrival : landed + period;
    const off: number = landed - values.swing * period;
    moves.push({
      ...step,
      start: Math.min(duration, off),
      end: Math.min(duration, landed),
    });
    instants.push(
      { name: `toeOff${j + 1}`, time: off },
      { name: `treadContact${j + 1}`, time: landed },
    );
  }
  return { moves, instants };
}
