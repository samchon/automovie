import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IHumanPoseBones } from "./IHumanPoseBones";

/*
 * Every bone of a canonical pose placed in the world, by name: forward
 * kinematics with the canonical joint axes and rest frames, the reading the
 * performance and the capture use, so a law that reads a pose it resolved
 * itself (where a hand hangs, where a thigh lies) sees what is displayed.
 *
 * `AutoMovieMotionHumanBody.create` snapshots the canonical FK prerequisites
 * once. One body's requested bone set is prepared once for repeated complete
 * poses. Later edits to that set do not change the captured demand. Every query
 * still admits all current authored records and returns a fresh map of fresh
 * frames; a requested set computes only its ancestor closure and returns only
 * those reachable bones.
 * Parameter body: The body.
 * Parameter requested: The names, copied now; omitted, all reachable bones are
 * returned in parent-first order.
 * Returns: The demand's reader.
 */
export function preparePoseBones(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): IHumanPoseBones {
  if (requested === undefined)
    return (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
      body.poseResolution.resolveMap(pose);
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(requested);
  return (
    pose: IAutoMoviePose,
  ): IAutoMovieResolvedBones =>
    demand.map(pose);
}
