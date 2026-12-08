import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    return AutoMovieEngineVector3.add(
      pivot,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(p, pivot),
      ),
    );
  }
  return {
    ...goal,
    point: about(goal.point),
    bend: about(goal.bend),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        turn,
        goal.rotation ?? AutoMovieEngineQuaternion.identity(),
      ),
    ),
  };
}
