import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanStrikingBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/** Place a bone-local surface frame at its owning posed bone. */
export function prepareStrikingRegionPlacement(
  local: IAutoMovieHumanoidSurfaces.IFrame,
): (bones: IAutoMovieResolvedBones) => IAutoMovieMotionHumanStrikingBody.IRegionResult {
  const bone: number = AutoMovieEngineBoneIndex[local.bone];
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal
  > =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
      local,
    );
  return (
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieMotionHumanStrikingBody.IRegionResult => place(bones[bone]!);
}
