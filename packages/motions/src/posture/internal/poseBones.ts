import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/*
 * Every bone of a canonical pose placed in the world, by name: forward
 * kinematics with the canonical joint axes and rest frames, the reading the
 * performance and the capture use, so a law that reads a pose it resolved
 * itself (where a hand hangs, where a thigh lies) sees what is displayed.
 *
 * `AutoMovieMotionHumanBody.create` snapshots the canonical FK prerequisites
 * once. Every pose receives full ordered joint admission; a requested set
 * computes only its ancestor closure and returns only those reachable bones. A
 * supplied operation reader shares exact unchanged dependency work with fresh
 * outputs. `preparePoseBones` binds this same body to a snapshot of
 * requested names once, then returns the same fresh map representation for
 * changing poses.
 * Parameter body: The body and its topology for the same, unchanged skeleton.
 * Parameter pose: The pose.
 * Parameter prepared: Optional exact FK reader owned and released by this
 * synchronous motion evaluation.
 * Parameter requested: Optional output bone set; omitted, all reachable bones are
 * returned in parent-first order.
 * Returns: Resolved bones by rig bone.
 */
export function poseBones(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  prepared?: IAutoMoviePoseResolution,
  requested?: ReadonlySet<AutoMovieHumanoidBone>,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  return body.poseResolution.resolveMap(pose, prepared, requested);
}
