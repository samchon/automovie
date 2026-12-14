import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A limb goal moved by a step. Its contact is an offset in the end bone.
 */
export function moved(
  goal: IAutoMovieHumanLimbGoal,
  step: IAutoMovieVector3,
): IAutoMovieHumanLimbGoal {
  return {
    ...goal,
    point: AutoMovieCoreVector3.add(goal.point, step),
    bend: AutoMovieCoreVector3.add(goal.bend, step),
  };
}
