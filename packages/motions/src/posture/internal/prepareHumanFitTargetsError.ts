import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanFitTargetsErrorAxesItem } from "./HumanFitTargetsErrorAxesItem";

/*
 * Point error projected on the declared axes; a bound is a metric radius.
 */
export function prepareHumanFitTargetsError(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  if (target.bound !== undefined && target.bound < 0)
    return (): IAutoMovieVector3 => {
    throw new Error("A point bound must be nonnegative metres");
  };
  const axes: readonly HumanFitTargetsErrorAxesItem[] = target.axes ?? ["x", "y", "z"];
  const x: boolean = axes.includes("x");
  const y: boolean = axes.includes("y");
  const z: boolean = axes.includes("z");
  const goal: IAutoMovieVector3 = target.goal;
  return (point: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: x ? point.x - goal.x : 0,
    y: y ? point.y - goal.y : 0,
    z: z ? point.z - goal.z : 0,
  });
}
