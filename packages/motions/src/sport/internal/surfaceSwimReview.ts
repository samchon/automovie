import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSwim,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Prepare the waterline review of a surface swim: at each requested second,
 * the mouth's clearance above the water plane, the pelvis's depth below it,
 * and the trunk's pitch from horizontal, read from the displayed bones. A
 * reviewer samples these at the falter's `dip` and `breath`, across a join and
 * at a recovery's settle.
 * Parameter body: The swimmer's body.
 * Parameter water: The water plane's world height, metres.
 * Returns: The review: from the displayed bones at a film second and the film
 * seconds to sample, one sample per second, in order.
 */
export function prepareSurfaceSwimReview(
  body: IAutoMovieMotionHumanBody,
  water: number,
): (
  bones: (t: number) => IAutoMovieResolvedBones,
  times: readonly number[],
) => IAutoMovieMotionHumanSwim.IWaterline[] {
  const mouth: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions.mouth;
  const mouthBone: number = AutoMovieEngineBoneIndex[mouth.bone];
  return (
    bones: (t: number) => IAutoMovieResolvedBones,
    times: readonly number[],
  ): IAutoMovieMotionHumanSwim.IWaterline[] =>
    times.map((t: number): IAutoMovieMotionHumanSwim.IWaterline => {
      const placed: IAutoMovieResolvedBones = bones(t);
      const hips: IAutoMovieVector3 =
        placed[AutoMovieEngineBoneIndex.hips]!.worldPosition;
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        placed[AutoMovieEngineBoneIndex.chest]!.worldPosition,
        hips,
      );
      return {
        seconds: t,
        mouth:
          AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
            mouth,
            placed[mouthBone]!,
          ).y - water,
        pelvis: water - hips.y,
        pitch: (Math.atan2(axis.y, Math.hypot(axis.x, axis.z)) * 180) / Math.PI,
      };
    });
}
