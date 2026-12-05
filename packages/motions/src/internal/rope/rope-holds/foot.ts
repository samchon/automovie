import type { AutoMovieHumanSide, IAutoMovieMotionHumanBase } from "@automovie/interface";

import type { IStep as IRopeHoldsStep } from "./IStep";

/**
 * A stance's hold of one foot.
 */
export function foot(
  step: IRopeHoldsStep,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBase.IHold | undefined {
  return step.stance.holds.find(
    (hold: IAutoMovieMotionHumanBase.IHold): boolean =>
      hold.effector.type === "foot" && hold.effector.side === side,
  );
}
