import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The hand on the ball: its palm's target, or with a glove the palm's turn
 * moved so the pocket meets the ball.
 */
export function prepareCatchPocketPoint(
  pocket: IAutoMovieVector3 | undefined,
): (
  back: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  if (pocket === undefined)
    return (back: IAutoMovieVector3): IAutoMovieVector3 => back;
  return (
    back: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.subtract(
      back,
      AutoMovieEngineQuaternion.rotateVector(rotation, pocket),
    );
}
