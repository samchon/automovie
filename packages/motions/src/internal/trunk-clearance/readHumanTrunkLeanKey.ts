import type { IAutoMovieMotionHumanTrunk } from "@automovie/interface";

/**
 * The last second whose goal a lean reads (`IWithinLean.readEnd`): `holdEnd` when
 * absent, `end` when that is absent too.
 */
export function readHumanTrunkLeanKey(
  lean: IAutoMovieMotionHumanTrunk.IWithinLean,
): number {
  return lean.readEnd ?? lean.holdEnd ?? lean.end;
}
