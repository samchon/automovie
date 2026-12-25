import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedBone, IAutoMovieRigPose, IAutoMovieSkinRig } from "@automovie/interface";

/** Where every link of a rig stands in the frame of its model at a pose. */
export function resolveRigBones(
  rig: IAutoMovieSkinRig,
  pose: IAutoMovieRigPose = { root: null, values: [] },
): readonly IAutoMovieResolvedBone[] {
  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(rig);
  return AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, poser.pose(pose).frames);
}
