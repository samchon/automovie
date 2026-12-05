import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieHumanLimbGoal, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Shift the foot goal and knee bend hint together.
 *
 * The offset is in world metres.
 */
export function shiftIceGlideGoal(
  goal: IAutoMovieHumanLimbGoal,
  by: IAutoMovieVector3,
): IAutoMovieHumanLimbGoal {
  return {
    ...goal,
    point: AutoMovieEngineVector3.add(goal.point, by),
    bend: AutoMovieEngineVector3.add(goal.bend, by),
  };
}
