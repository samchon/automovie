import type {
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorHand,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The hand an effector names, or the refusal of any other effector.
 */
export function handOf(
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionHumanEffectorHand {
  if (effector.type === "hand") return effector;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "effector",
    value: effector.type,
    reason: `a path is traced by a hand surface, not by the ${effector.type}`,
    fix:
      effector.type === "held"
        ? "trace the holding hand's surface"
        : "move the body part with AutoMovieMotionHumanReach",
  });
}
