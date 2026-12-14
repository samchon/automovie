import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClinch,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A partner's region on displayed bones, moved across by a share of the half
 * shoulder width toward the partner's left.
 * Parameter body: The partner's body.
 * Parameter bones: The partner's displayed bones.
 * Parameter region: The region.
 * Parameter across: The share across.
 * Returns: The point and outward normal, world.
 */
export function preparePlace(
  body: IAutoMovieMotionHumanBody,
  region: AutoMovieHumanoidRegion,
  across: number,
): (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieMotionHumanClinch.IPlaceResult {
  const frame: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions[region];
  const index: number = AutoMovieCoreBoneIndex[frame.bone];
  const shift: number = across * body.measure.shoulderHalfWidth;
  const place: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal
  > =
    AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
      frame,
    );
  return (
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieMotionHumanClinch.IPlaceResult => {
    const placed: ReturnType<typeof place> = place(bones[index]!);
    if (across === 0) return placed;
    const left: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(
        bones[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition,
        bones[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition,
      ),
    );
    return {
      point: AutoMovieCoreVector3.add(
        placed.point,
        AutoMovieCoreVector3.scale(left, shift),
      ),
      normal: placed.normal,
    };
  };
}
