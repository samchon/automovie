import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IGoal as IPrepareStepOverGoal } from "./IGoal";

/** A side's leg goal in a posture. */
export function goal(
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): IPrepareStepOverGoal {
  const goal: IAutoMovieHumanLimbGoal = posture.limbs[`${side}Leg`]!;
  return { ...goal, rotation: goal.rotation! };
}
