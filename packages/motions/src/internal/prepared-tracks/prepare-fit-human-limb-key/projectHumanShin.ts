import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Place the displayed knee back on the original hip-to-material circle.
 * A projection about the ankle may have followed a different legal swivel.
 * Keep the original circle radius, hip and material point for the retry.
 */
export function projectHumanShin(
  goal: IAutoMovieHumanLimbGoal,
  hip: IAutoMovieVector3,
  mark: IAutoMovieVector3,
  shown: IAutoMovieVector3,
  share: number,
): IAutoMovieHumanLimbGoal | undefined {
  const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(mark, hip);
  const square: number = AutoMovieCoreVector3.dot(line, line);
  if (square === 0 || share <= 0 || share >= 1) return undefined;
  const center: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    hip,
    line,
    AutoMovieCoreVector3.dot(AutoMovieCoreVector3.subtract(goal.bend, hip), line) / square,
  );
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    shown,
    center,
  );
  const lateral: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    offset,
    line,
    -AutoMovieCoreVector3.dot(offset, line) / square,
  );
  const width: number = AutoMovieCoreVector3.length(lateral);
  const radius: number = AutoMovieCoreVector3.distance(center, goal.bend);
  if (width <= 1e-12 || radius <= 1e-12) return undefined;
  const bend: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    center,
    lateral,
    radius / width,
  );
  if (AutoMovieCoreVector3.distance(bend, goal.bend) <= 1e-12) return undefined;
  const point: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    bend,
    AutoMovieCoreVector3.subtract(mark, bend),
    1 / share,
  );
  return { ...goal, bend, point };
}
