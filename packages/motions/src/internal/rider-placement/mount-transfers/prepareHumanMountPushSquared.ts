import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMountPushTwist } from "./IHumanMountPushTwist";
import { prepareHumanMountPushTwist } from "./prepareHumanMountPushTwist";

/**
 * A leg's goal with its foot turned about the shank to a given turn out of
 * the knee's plane (`twist`), the ankle kept where it is: a law easing the
 * turn between two feasible ends keeps the knee's closed-form root on its own
 * side all the way.
 * Parameter body: The body.
 * Parameter hip: The hip joint, world metres.
 * Parameter goal: The leg's goal.
 * Parameter degrees: The turn the foot is to keep, degrees.
 * Returns: The goal, its foot turned; unchanged for a degenerate leg.
 */
export function prepareHumanMountPushSquared(
  body: IAutoMovieMotionHumanBody,
): (
  hip: IAutoMovieVector3,
  goal: IAutoMovieHumanLimbGoal,
  degrees: number,
) => IAutoMovieHumanLimbGoal {
  const twist: ReturnType<typeof prepareHumanMountPushTwist> = prepareHumanMountPushTwist(
    body,
  );
  return (
    hip: IAutoMovieVector3,
    goal: IAutoMovieHumanLimbGoal,
    degrees: number,
  ): IAutoMovieHumanLimbGoal => {
    const now: IHumanMountPushTwist | null = twist(hip, goal);
    if (now === null || goal.rotation === undefined) return goal;
    return {
      ...goal,
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.prepareAxisAngle(now.shank)(
            degrees - now.degrees,
          ),
          goal.rotation,
        ),
      ),
    };
  };
}
