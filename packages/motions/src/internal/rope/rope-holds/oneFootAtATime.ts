import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import type { IStep as IRopeHoldsStep } from "./IStep";
import { foot } from "./foot";
import { sameHoldTarget } from "./sameHoldTarget";

/*
 * The holds and the clock a rope crossing hangs on (`ropeSupport`,
 * `prepareBaseRopeTraverse`): a hold is a frame offset from the rope's line, turned so
 * its outward normal faces where the contact presses from, and a crossing's
 * stances are reached one after another on a sequence of named phases.
 */

/**
 * Insert, wherever both feet change between two stances, a stance in which
 * only the left foot has moved: a climber re-sets one foot of the lock after
 * the other, so two hands and a foot always bear between moves.
 * Parameter steps: The stances in order.
 * Returns: The stances with the intermediate ones, named `<name>Left`.
 */
export function oneFootAtATime(steps: readonly IRopeHoldsStep[]): IRopeHoldsStep[] {
  // Each stance's feet and the places they bear on, found once.
  const lefts: (IAutoMovieMotionHumanBase.IHold | undefined)[] = steps.map(
    (step: IRopeHoldsStep): IAutoMovieMotionHumanBase.IHold | undefined =>
      foot(step, "left"),
  );
  const rights: (IAutoMovieMotionHumanBase.IHold | undefined)[] = steps.map(
    (step: IRopeHoldsStep): IAutoMovieMotionHumanBase.IHold | undefined =>
      foot(step, "right"),
  );
  const out: IRopeHoldsStep[] = [];
  steps.forEach((step: IRopeHoldsStep, i: number): void => {
    const before: IRopeHoldsStep | undefined = steps[i - 1];
    const right: IAutoMovieMotionHumanBase.IHold | undefined = rights[i - 1];
    if (
      before !== undefined &&
      right !== undefined &&
      lefts[i] !== undefined &&
      !sameHoldTarget(lefts[i - 1]?.target, lefts[i]?.target) &&
      !sameHoldTarget(right.target, rights[i]?.target)
    )
      out.push({
        ...step,
        stance: {
          ...step.stance,
          time: `${step.stance.time}Left`,
          holds: [
            ...step.stance.holds.filter(
              (hold: IAutoMovieMotionHumanBase.IHold): boolean =>
                !(hold.effector.type === "foot" && hold.effector.side === "right"),
            ),
            right,
          ],
        },
      });
    out.push(step);
  });
  return out;
}
