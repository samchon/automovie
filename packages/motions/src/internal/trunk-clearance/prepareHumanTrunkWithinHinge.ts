import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IHumanTrunkWithinHinge } from "./IHumanTrunkWithinHinge";
import type { IHumanTrunkWithinWristGoal } from "./IHumanTrunkWithinWristGoal";
import { isHumanTrunkHingeEffector } from "./isHumanTrunkHingeEffector";
import { prepareHumanTrunkWithinWrist } from "./prepareHumanTrunkWithinWrist";
import { readHumanTrunkWithinArmSide } from "./readHumanTrunkWithinArmSide";

/**
 * The hinge that keeps one hand goal within its reach at a second of its hold.
 */
export function prepareHumanTrunkWithinHinge(
  context: IAutoMovieMotionHumanActionContext,
  goal: IHumanTrunkWithinWristGoal,
): IHumanTrunkWithinHinge {
  return {
    lean: goal.lean,
    arm: isHumanTrunkHingeEffector(goal.lean.goal.effector.type)
      ? null
      : readHumanTrunkWithinArmSide(goal),
    wrist: prepareHumanTrunkWithinWrist(context, goal),
  };
}
