import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A limb goal turned rigidly about a world point.
 */
export function turned(
  goal: IAutoMovieHumanLimbGoal,
  pivot: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): IAutoMovieHumanLimbGoal {
  function about(p: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      pivot,
      AutoMovieCoreQuaternion.rotateVector(
        turn,
        AutoMovieCoreVector3.subtract(p, pivot),
      ),
    );
  }
  return {
    ...goal,
    point: about(goal.point),
    bend: about(goal.bend),
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        turn,
        goal.rotation ?? AutoMovieCoreQuaternion.identity(),
      ),
    ),
  };
}
