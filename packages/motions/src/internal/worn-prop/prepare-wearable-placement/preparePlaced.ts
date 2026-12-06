import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(at.normal)(turn),
        aligned,
      ),
    );
    return {
      position: AutoMovieEngineVector3.subtract(
        at.point,
        AutoMovieEngineQuaternion.rotateVector(rotation, socket),
      ),
      rotation,
    };
  };
}
