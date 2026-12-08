import { AutoMovieEngineVector3 } from "@automovie/engine";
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
    point: AutoMovieEngineVector3.add(goal.point, step),
    bend: AutoMovieEngineVector3.add(goal.bend, step),
  };
}
