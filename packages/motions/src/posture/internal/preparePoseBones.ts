import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IHumanPoseBones } from "./IHumanPoseBones";

/*
 * Prepare one body's requested bone set once for repeated complete poses.
 * Later edits to that set do not change the captured demand. Every query still
 * admits all current authored records and returns a fresh map of fresh frames.
 * Parameter body: The body.
 * Parameter requested: The names, copied now.
 * Returns: The demand's reader.
 */
export function preparePoseBones(
  body: IAutoMovieMotionHumanBody,
  requested: ReadonlySet<AutoMovieHumanoidBone>,
): IHumanPoseBones {
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(requested);
  return (
    pose: IAutoMoviePose,
    prepared?: IAutoMoviePoseResolution,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
    demand.map(pose, prepared);
}
