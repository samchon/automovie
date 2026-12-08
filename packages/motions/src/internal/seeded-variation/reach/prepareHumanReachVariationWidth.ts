import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare the goal width measured along a world direction.
 *
 * Project box tolerances in the target's frame. With no positional tolerance,
 * the width is absent.
 */
export function prepareHumanReachVariationWidth(
  goal: IAutoMovieMotionHumanEffectorGoal,
): (
  rotation: IAutoMovieQuaternion,
  direction: IAutoMovieVector3,
) => number | undefined {
  const position = goal.tolerance?.position;
  if (position === undefined) return (): undefined => undefined;
  if (position.type === "ball") {
    const width: number = 2 * position.radius;
    return (): number => width;
  }
  const extent: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    position.upper,
    position.lower,
  );
  return (
    rotation: IAutoMovieQuaternion,
    direction: IAutoMovieVector3,
  ): number => {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(rotation),
      direction,
    );
    return (
      Math.abs(local.x) * extent.x +
      Math.abs(local.y) * extent.y +
      Math.abs(local.z) * extent.z
    );
  };
}
