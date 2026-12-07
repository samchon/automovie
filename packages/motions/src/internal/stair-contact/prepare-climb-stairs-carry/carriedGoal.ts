import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * A limb's goal moved by a carry; one attached to a bone rides it already.
 */
export function carriedGoal(
  goal: IAutoMovieHumanLimbGoal,
  carry: IAutoMovieMotionHumanSupportCarry.ICarry,
): IAutoMovieHumanLimbGoal {
  if (goal.on !== undefined) return goal;
  const rotation: IAutoMovieQuaternion | undefined = goal.rotation;
  return {
    ...goal,
    point: carry.point(goal.point),
    bend: carry.point(goal.bend),
    ...(rotation === undefined
      ? {}
      : {
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(carry.turn, rotation),
          ),
        }),
  };
}
