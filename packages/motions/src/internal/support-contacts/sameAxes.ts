import type { IAutoMovieMotionHumanBodyFitTypes } from "@automovie/interface";

/**
 * Whether two targets constrain the same axes, in the same order.
 */
export function sameAxes(
  a: IAutoMovieMotionHumanBodyFitTypes.ITarget["axes"],
  b: IAutoMovieMotionHumanBodyFitTypes.ITarget["axes"],
): boolean {
  return a === undefined || b === undefined
    ? a === b
    : a.length === b.length &&
        a.every((axis: "x" | "y" | "z", i: number): boolean => axis === b[i]);
}
