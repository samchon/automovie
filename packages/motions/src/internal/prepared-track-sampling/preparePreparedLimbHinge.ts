import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * The turn about a limb's hinge that a clinical flexion makes, radians.
 */
export function preparePreparedLimbHinge(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
): (flexion: number) => number {
  const { lower } = constants.chain;
  const { hinge }: IAutoMoviePrepareChainConstants.IConstants = constants;
  return (flexion: number): number => {
    const q: IAutoMovieQuaternion = body.poseResolution.joint({
      bone: lower,
      flexion,
      abduction: null,
      twist: null,
    });
    return (
      2 * Math.atan2(q.x * hinge.x + q.y * hinge.y + q.z * hinge.z, q.w)
    );
  };
}
