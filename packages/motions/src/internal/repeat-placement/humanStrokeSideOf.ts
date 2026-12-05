import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The arm an effector belongs to: a hand's own, or the hand holding a held
 * prop at the entry.
 */
export function humanStrokeSideOf(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
): AutoMovieHumanSide {
  if (effector.type === "hand" || effector.type === "foot")
    return effector.side;
  if (effector.type === "held") {
    if (context.entry.holds.left === effector.prop) return "left";
    if (context.entry.holds.right === effector.prop) return "right";
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "effector.prop",
      value: effector.prop,
      reason: `no hand holds ${effector.prop} as the stroke begins`,
      fix: "take hold of the prop before the stroke",
    });
  }
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "effector",
    value: effector.type,
    reason: `a stroke moves a hand, a held prop or a foot, not a ${effector.type}`,
    fix: "stroke with a hand surface, a held prop's point or a foot",
  });
}
