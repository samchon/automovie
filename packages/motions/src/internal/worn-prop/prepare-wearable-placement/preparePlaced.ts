import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The wearable's frame at a turn about the region's normal, its socket on the
 * region's point.
 */
export function preparePlaced(
  wear: IAutoMovieAffordance,
): (
  at: IAutoMovieMotionHumanTrunk.IRegionResult,
  aligned: IAutoMovieQuaternion,
  turn: number,
) => IAutoMovieRigidTransform {
  const socket: IAutoMovieVector3 = wear.frame.translation;
  return (
    at: IAutoMovieMotionHumanTrunk.IRegionResult,
    aligned: IAutoMovieQuaternion,
    turn: number,
  ): IAutoMovieRigidTransform => {
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.prepareAxisAngle(at.normal)(turn),
        aligned,
      ),
    );
    return {
      position: AutoMovieCoreVector3.subtract(
        at.point,
        AutoMovieCoreQuaternion.rotateVector(rotation, socket),
      ),
      rotation,
    };
  };
}
