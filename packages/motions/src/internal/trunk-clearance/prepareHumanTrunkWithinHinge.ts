import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import type { IHumanTrunkWithinWristGoal } from "./IHumanTrunkWithinWristGoal";
import type { IHumanTrunkWithinHinge } from "./IHumanTrunkWithinHinge";
import { isHumanTrunkHingeEffector } from "./isHumanTrunkHingeEffector";
import { readHumanTrunkWithinArmSide } from "./readHumanTrunkWithinArmSide";
import { prepareHumanTrunkWithinWrist } from "./prepareHumanTrunkWithinWrist";

/**
 * The hinge that keeps one hand goal within its reach at a second of its hold.
 */
export function prepareHumanTrunkWithinHinge(
  context: IAutoMovieMotionHumanActionContext,
  goal: IHumanTrunkWithinWristGoal,
): IHumanTrunkWithinHinge {
  return {
    lean: goal.lean,
    arm: isHumanTrunkHingeEffector(goal.lean.goal.effector.type) ? null : readHumanTrunkWithinArmSide(goal),
    wrist: prepareHumanTrunkWithinWrist(context, goal),
  };
}
