import type { IAutoMovieMotionFrameTargetProportional } from "@automovie/interface";

/** A distance in lengths of the performer's arm from shoulder to wrist. */
export function armLengths(
  share: number,
): IAutoMovieMotionFrameTargetProportional.IDistance {
  return { shares: { upperArm: share, forearm: share } };
}
