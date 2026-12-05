import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * The mid bone's world rotation below the limb's root, whose own rotation is
 * left out of `root`.
 */
export function preparePreparedLimbMiddle(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
): (
  root: IAutoMovieQuaternion,
  upper: IAutoMovieJointPose,
  lower: IAutoMovieJointPose,
) => IAutoMovieQuaternion {
  const { lowerRotation }: IAutoMoviePrepareChainConstants.IConstants =
    constants;
  return (
    root: IAutoMovieQuaternion,
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          root,
          body.poseResolution.joint(upper),
        ),
        lowerRotation,
      ),
      body.poseResolution.joint(lower),
    );
}
