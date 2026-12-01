import type { IAutoMovieMotionHumanBodyFitTypes, IAutoMovieVector3 } from "@automovie/interface";
import type { HumanFitTargetsErrorAxesItem } from "./HumanFitTargetsErrorAxesItem";

/*
 * Point error projected on the declared axes; a bound is a metric radius.
 */
export function humanFitTargetsError(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (target.bound !== undefined && target.bound < 0)
    throw new Error("A point bound must be nonnegative metres");
  const axes: readonly HumanFitTargetsErrorAxesItem[] = target.axes ?? ["x", "y", "z"];
  return {
    x: axes.includes("x") ? point.x - target.goal.x : 0,
    y: axes.includes("y") ? point.y - target.goal.y : 0,
    z: axes.includes("z") ? point.z - target.goal.z : 0,
  };
}
