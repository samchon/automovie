import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";

/**
 * A leg goal's foot, turned with the posture where the goal turns none.
 */
export function footOf(
  goal: IAutoMovieHumanLimbGoal,
  yaw: number,
): IAutoMovieMotionHumanFoot.IPlacement {
  return { ankle: goal.point, rotation: goal.rotation ?? humanFrameTurn(yaw) };
}
