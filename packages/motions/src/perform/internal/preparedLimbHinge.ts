import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/*
 * The turn about a limb's hinge that a clinical flexion makes, radians.
 */
export function preparedLimbHinge(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
  flexion: number,
): number {
  const q: IAutoMovieQuaternion = body.poseResolution.joint({
    bone: constants.chain.lower,
    flexion,
    abduction: null,
    twist: null,
  });
  return (
    2 *
    Math.atan2(
      q.x * constants.hinge.x +
        q.y * constants.hinge.y +
        q.z * constants.hinge.z,
      q.w,
    )
  );
}
