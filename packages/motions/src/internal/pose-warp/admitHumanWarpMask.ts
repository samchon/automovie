import type { IAutoMovieMotionWarp } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * A mask whose weights lie in [0, 1] and whose rotation rate is at least 1,
 * refused otherwise.
 */
export function admitHumanWarpMask(
  mask: IAutoMovieMotionWarp.IMask | undefined,
): IAutoMovieMotionWarp.IMask | undefined {
  if (mask === undefined) return undefined;
  const weights: readonly number[] = [
    ...(mask.translation === undefined
      ? []
      : [mask.translation.x, mask.translation.y, mask.translation.z]),
    ...(mask.rotation === undefined ? [] : [mask.rotation]),
  ];
  if (weights.some((w: number): boolean => !(w >= 0 && w <= 1)))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "mask",
      value: mask,
      reason: "a mask weighs each axis between none and all of the warp",
      fix: "give every translation and rotation weight in [0, 1]",
    });
  if (mask.rotationRate !== undefined && !(mask.rotationRate >= 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "mask.rotationRate",
      value: mask.rotationRate,
      reason: "a turn cannot complete after the translation it lands with",
      fix: "give a rotation rate of 1 or more",
    });
  return mask;
}
