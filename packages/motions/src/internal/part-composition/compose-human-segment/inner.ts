import type { IAutoMovieMotionHumanComposed } from "@automovie/interface";

/**
 * A nearby second's fits under an overlay's branch; none to continue where that
 * second has no such branch.
 */
export function inner(
  near: IAutoMovieMotionHumanComposed.INear | undefined,
  branch: "over" | "without",
): IAutoMovieMotionHumanComposed.INear | undefined {
  return near === undefined
    ? undefined
    : { ...near, fits: near.fits[branch] ?? { leaf: [], carried: {} } };
}
