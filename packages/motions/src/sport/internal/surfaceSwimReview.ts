import {
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSwim,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The waterline review of a surface swim: at each requested second, the
 * mouth's clearance above the water plane, the pelvis's depth below it, and
 * the trunk's pitch from horizontal, read from the displayed bones. A
 * reviewer samples these at the falter's `dip` and `breath`, across a join and
 * at a recovery's settle.
 * Parameter body: The swimmer's body.
 * Parameter bones: The displayed bones at a film second.
 * Parameter water: The water plane's world height, metres.
 * Parameter seconds: The film seconds to sample.
 * Returns: One sample per second, in order.
 */
export function surfaceSwimReview(
  body: IAutoMovieMotionHumanBody,
  bones: (
    seconds: number,
  ) => ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  water: number,
  seconds: readonly number[],
): IAutoMovieMotionHumanSwim.IWaterline[] {
  const mouth: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions.mouth;
  return seconds.map((second: number): IAutoMovieMotionHumanSwim.IWaterline => {
    const at: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      bones(second);
    const hips: IAutoMovieVector3 = at.get("hips")!.worldPosition;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      at.get("chest")!.worldPosition,
      hips,
    );
    return {
      seconds: second,
      mouth:
        AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
          mouth,
          at.get(mouth.bone)!,
        ).y - water,
      pelvis: water - hips.y,
      pitch: (Math.atan2(axis.y, Math.hypot(axis.x, axis.z)) * 180) / Math.PI,
    };
  });
}
