import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionManner, IAutoMovieMotionHumanPhases, IAutoMovieMotionHumanBase } from "@automovie/interface";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";

import type { IStep as IRopeHoldsStep } from "./IStep";
import type { IClock as IRopeHoldsClock } from "./IClock";
import { OPEN } from "./OPEN";

/**
 * Lay the crossing's stances on one clock: the move into each stance takes
 * its seconds, its name is the instant it is reached, and the last is
 * reached at the end (its name kept as an alias).
 * Parameter context: The crossing's context.
 * Parameter steps: The stances in order, each named by its `at`.
 * Parameter manner: The performer's manner, which varies each move.
 * Returns: The phases and the stances, the last at `end`.
 */
export function clock(
  context: IAutoMovieMotionHumanActionContext,
  steps: readonly IRopeHoldsStep[],
  manner: IAutoMovieMotionManner | undefined,
): IRopeHoldsClock {
  const names: string[] = steps.map(
    (step: IRopeHoldsStep): string => step.stance.time,
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: steps.map(
        (step: IRopeHoldsStep, i: number): IAutoMovieMotionHumanPhases.IPhase<string> => ({
          name: i === 0 ? OPEN : names[i - 1]!,
          length: step.duration,
          ...(i === 0 ? { event: false } : {}),
          ...(step.fixed === true ? { fixed: true } : {}),
        }),
      ),
      names: { end: names.at(-1)! },
      ...(manner === undefined ? {} : { manner }),
    });
  return {
    phases,
    stances: steps.map(
      (step: IRopeHoldsStep, i: number): IAutoMovieMotionHumanBase.IHangStance<string> =>
        i === steps.length - 1 ? { ...step.stance, time: "end" } : step.stance,
    ),
  };
}
