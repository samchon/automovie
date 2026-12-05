import type {
  AutoMovieHumanoidBone,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { ISeatedAnkleCrossLegPose } from "./ISeatedAnkleCrossLegPose";

/** Bind the seated entry and project each candidate's two live joints. */
export function prepareSeatedAnkleCrossFrames(
  rig: Pick<IAutoMovieSkeletonPoseResolution.IRig, "preparePose">,
  source: IAutoMoviePose,
  moving: readonly AutoMovieHumanoidBone[],
  hip: AutoMovieHumanoidBone,
  knee: AutoMovieHumanoidBone,
): (leg: ISeatedAnkleCrossLegPose) => IAutoMovieResolvedBones {
  const fixed: IAutoMovieSkeletonPoseResolution.IOverlayReader = rig.preparePose(
    source,
    moving,
  );
  // Preserve the order of the last hip and knee records the candidate replaces.
  let hipFirst: boolean = false;
  for (let index: number = source.joints.length - 1; index >= 0; --index) {
    const bone: AutoMovieHumanoidBone = source.joints[index]!.bone;
    if (bone !== hip && bone !== knee) continue;
    hipFirst = bone === knee;
    break;
  }
  return hipFirst
    ? (leg: ISeatedAnkleCrossLegPose): IAutoMovieResolvedBones =>
        fixed.resolveMap([leg.hip, leg.knee])
    : (leg: ISeatedAnkleCrossLegPose): IAutoMovieResolvedBones =>
        fixed.resolveMap([leg.knee, leg.hip]);
}
