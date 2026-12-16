import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { compileMotionFoundation } from "../motion-compiler/composition/compileMotionFoundation";
import { prepareHumanBaseWithPart } from "../part-composition/prepareHumanBaseWithPart";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { UnderbodyReachPhase } from "./UnderbodyReachPhase";
import { prepareUnderbodyReach } from "./prepareUnderbodyReach";

/**
 * Place the working palm while preserving the lying supports.
 *
 * @see https://www.ccohs.ca/oshanswers/safety_haz/garages/working_under.html
 */
export function prepareHumanUnderbodyReach(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IWorkUnderCar>,
): ReturnType<typeof prepareUnderbodyReach> {
  const { side, target, approachSeconds, holdSeconds, withdrawSeconds }: AutoMovieMotionHumanTasks.IWorkUnderCar =
    context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<UnderbodyReachPhase>> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "approach", length: approachSeconds, fixed: true, event: false },
        { name: "contact", length: holdSeconds, fixed: true },
        { name: "withdraw", length: withdrawSeconds, fixed: true },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | UnderbodyReachPhase | "end"> = clock.value;
  const base: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> =
    withContactWarnings(
      compileMotionFoundation("lie")(context, phases),
      clock,
    );
  if (!base.success) return base;
  const free: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
    context,
    { side, axis: "side" },
  );
  if (!free.success)
    return prepareHumanBaseWithPart<UnderbodyReachPhase>(context, { clocks: [phases], parts: [base, free] });
  const arm: IAutoMovieMotionHumanPartReachArm<"start" | UnderbodyReachPhase | "end"> = {
    type: "reachArm",
    get props(): IAutoMovieMotionHumanPartReachArm<"start" | UnderbodyReachPhase | "end">["props"] {
      return {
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
      };
    },
  };
  return prepareUnderbodyReach(context,{ clocks: [phases], parts: [base], operands: [arm] });
}
