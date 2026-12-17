import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanStrikingBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/** Place a bone-local surface frame at its owning posed bone. */
export function prepareStrikingRegionPlacement(
  local: IAutoMovieHumanoidSurfaces.IFrame,
): (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieMotionHumanStrikingBody.IRegionResult {
  const bone: number = AutoMovieCoreBoneIndex[local.bone];
  const place: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal
  > =
    AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
      local,
    );
  return (
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieMotionHumanStrikingBody.IRegionResult => place(bones[bone]!);
}
