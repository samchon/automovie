import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { HUMAN_ARM_CHART_SCALE } from "./HUMAN_ARM_CHART_SCALE";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HUMAN_ARM_TRAJECTORY_RANGE } from "./HUMAN_ARM_TRAJECTORY_RANGE";
import { humanArmSwingRadius } from "./HumanArmTrajectoryInvalid";

/*
 * Build the elastic domain rows at one arm's inner waypoint.
 * Parameter c: The trajectory context.
 * Parameter a: The arm.
 * Parameter k: The waypoint.
 * Parameter v: The iterate's arm coordinates.
 * Parameter index: The convex model's mapping from arm, waypoint and free
 * coordinate to a variable.
 * Parameter weight: The exact penalty's weight, the one every other constraint row
 * of the subproblem carries.
 * Returns: The chart-disc row where active and the exact coordinate boxes, each
 * in the tolerance units of `HUMAN_ARM_TRAJECTORY_RANGE`, as the
 * evaluation reads them (`HumanArmTrajectoryRangeExcess`).
 */
export function HumanArmTrajectoryRanges(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  v: readonly number[],
  index: (a: number, k: number, f: number) => number,
  weight: number,
): IAutoMovieMotionHumanQuadraticProgram.IRow[] {
  const rows: IAutoMovieMotionHumanQuadraticProgram.IRow[] = [];
  const xy: number = Math.hypot(v[0]!, v[1]!);
  if (xy > 0.6 * HUMAN_ARM_CHART_SCALE)
    rows.push({
      key: `r|${a}|${k}`,
      index: [index(a, k, 0), index(a, k, 1)],
      coef: [(HUMAN_ARM_TRAJECTORY_RANGE * v[0]!) / xy, (HUMAN_ARM_TRAJECTORY_RANGE * v[1]!) / xy],
      l: -Infinity,
      u: HUMAN_ARM_TRAJECTORY_RANGE * (humanArmSwingRadius(c, a) - xy),
      weight,
    });
  c.free[a]!.forEach((d: number, f: number): void => {
    const bound: [number, number] | null | undefined = c.bounds[a]![d];
    if (bound === null || bound === undefined) return;
    rows.push({
      key: `b|${a}|${k}|${d}`,
      index: [index(a, k, f)],
      coef: [HUMAN_ARM_TRAJECTORY_RANGE],
      l: HUMAN_ARM_TRAJECTORY_RANGE * (bound[0] - v[d]!),
      u: HUMAN_ARM_TRAJECTORY_RANGE * (bound[1] - v[d]!),
      weight,
    });
  });
  return rows;
}
