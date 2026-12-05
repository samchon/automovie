import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The reach from a root joint to a point.
 * Parameter length: The limb's two segments laid straight, metres.
 * Returns: The check of a limb's root joint and the point its end is asked to
 * take, world metres.
 */
export function prepareMeasureHumanReach(
  length: number,
): (
  root: IAutoMovieVector3,
  point: IAutoMovieVector3,
) => IAutoMovieMotionHumanReach.ICheck {
  return (
    root: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanReach.ICheck => {
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(point, root),
    );
    return {
      root,
      length,
      distance,
      shortfall: Math.max(0, distance - length),
    };
  };
}
