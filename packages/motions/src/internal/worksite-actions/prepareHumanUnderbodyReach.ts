import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";

/**
 * Place the working palm while preserving the lying supports.
 *
 * @see https://www.ccohs.ca/oshanswers/safety_haz/garages/working_under.html
 */
export function prepareHumanUnderbodyReach(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IWorkUnderCar>,
): IAutoMovieMotionHumanPrepared {
  const { side, target, approachSeconds, holdSeconds, withdrawSeconds }: AutoMovieMotionHumanTasks.IWorkUnderCar =
    context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "contact" | "withdraw" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: approachSeconds, fixed: true, event: false },
      { name: "contact", length: holdSeconds, fixed: true },
      { name: "withdraw", length: withdrawSeconds, fixed: true },
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.lie(context, { phases });
  AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        recourse: [],
        back: "end",
        stages: [
          {
            type: "goal",
            start: "contact",
            end: "withdraw",
            touch: true,
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target,
              align: "contact",
              track: "frozen",
            },
          },
        ],
      }),
    ],
    decisive: "contact",
  });
}
