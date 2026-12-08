import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { IHandoverUprightFrame } from "./IHandoverUprightFrame";

/**
 * The acting arm's goal with its rotation at a yaw.
 */
export function handoverPosedYawGoal(
  frame: IHandoverUprightFrame,
  yaw: number,
): IAutoMovieHumanLimbGoal {
  const { point, ...rest }: typeof frame.goal = frame.goal;
  return { point, rotation: frame.rotation(yaw), ...rest };
}
