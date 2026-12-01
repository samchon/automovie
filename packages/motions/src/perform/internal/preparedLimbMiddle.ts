import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/*
 * The mid bone's world rotation below the limb's root, whose own rotation is
 * left out of `root`.
 */
export function preparedLimbMiddle(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
  root: IAutoMovieQuaternion,
  upper: IAutoMovieJointPose,
  lower: IAutoMovieJointPose,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        root,
        body.poseResolution.joint(upper),
      ),
      constants.lowerRotation,
    ),
    body.poseResolution.joint(lower),
  );
}
