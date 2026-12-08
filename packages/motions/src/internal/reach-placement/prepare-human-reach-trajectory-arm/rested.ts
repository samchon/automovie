import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { IHumanReachTrajectoryGoal } from "../IHumanReachTrajectoryGoal";
import { humanReachTrajectoryOwn } from "../humanReachTrajectoryOwn";

/**
 * The performer's own segment a hand goal lays the hand on, declared as its
 * rest (`IAutoMovieHumanLimbGoal.restsOwn`) so the hand's placement on it is
 * not read as a collision; none for any other target.
 */
export function rested(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): { restsOwn?: IAutoMovieHumanLimbGoal.OwnRests } {
  const bone: AutoMovieHumanoidBone | undefined = humanReachTrajectoryOwn(
    context,
    props.goal.target,
  );
  return bone === undefined ? {} : { restsOwn: [bone] };
}
