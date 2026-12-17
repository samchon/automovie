import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import type { IHumanTrunkWithinWristGoal } from "./IHumanTrunkWithinWristGoal";

/** The arm a goal's hinge reads: a held prop's, a hand's, else the right. */
export function readHumanTrunkWithinArmSide(
  goal: IHumanTrunkWithinWristGoal,
): AutoMovieHumanSide {
  const effector: IAutoMovieMotionHumanEffectorGoal["effector"] =
    goal.lean.goal.effector;
  return goal.held?.side ??
    (effector.type === "hand" ? effector.side : "right");
}
