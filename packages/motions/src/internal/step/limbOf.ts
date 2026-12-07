import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The limb that carries an effector to its goal, for `stance`'s reach reads:
 * a hand, elbow or forearm on its arm, a foot or knee on its leg, a held
 * prop on the arm whose hand holds it at the entry.
 */
export function limbOf(
  effector: IAutoMovieMotionHumanEffector,
  holds: IAutoMovieMotionHumanActionContext["entry"]["holds"],
): IAutoMovieMotionHumanReach.Limb {
  switch (effector.type) {
    case "hand":
    case "elbow":
    case "forearm":
      return effector.side === "left" ? "leftArm" : "rightArm";
    case "foot":
    case "knee":
    case "shin":
      return effector.side === "left" ? "leftLeg" : "rightLeg";
    case "held":
      if (holds.left === effector.prop) return "leftArm";
      if (holds.right === effector.prop) return "rightArm";
      break;
    case "head":
    case "pelvis":
    case "chest":
    case "back":
    case "worn":
      break;
  }
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "goals",
    value: effector.type,
    reason: `a ${effector.type} goal is carried by no limb a stance can bring within reach`,
    fix: "give stance hand, foot, knee, elbow, forearm or held-prop goals",
  });
}
