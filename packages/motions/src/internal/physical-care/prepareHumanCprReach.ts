import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  type AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareCprHandPlacement } from "./prepareCprHandPlacement";

/**
 * Stage the kneeling performer's palms on the supplied contact frames, the
 * trunk leaning over them as far as the palms need, since the rescuer kneels
 * beside the casualty with the shoulders brought over the hands.
 *
 * @see https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines
 */
export function prepareHumanCprReach(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ICprReach>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { leftPalm, rightPalm, reachSeconds, holdSeconds }: AutoMovieMotionHumanTasks.ICprReach =
    context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "handsPlaced", never>> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "approach", length: reachSeconds, fixed: true, event: false },
        { name: "handsPlaced", length: holdSeconds, fixed: true },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "handsPlaced" | "end"> = clock.value;
  const base: ReturnType<typeof AutoMovieMotionHumanBase.kneel> = AutoMovieMotionHumanBase.kneel(
    context,
    { phases },
  );
  if (!base.success) return withContactWarnings(base, clock);
  return withContactWarnings(
    prepareCprHandPlacement(context, {
      clocks: [phases],
      parts: [base],
      operands: [{
        type: "reachBoth",
        get props(): IAutoMovieMotionHumanPartReachBoth<"start" | "approach" | "handsPlaced" | "end">["props"] {
          return {
            left: {
              side: "left",
              recourse: ["lean"],
              stages: [
                {
                  type: "goal",
                  start: "handsPlaced",
                  end: "end",
                  touch: true,
                  goal: {
                    effector: { type: "hand", side: "left", surface: "palm" },
                    target: leftPalm,
                    align: "contact",
                    track: "frozen",
                  },
                },
              ],
            },
            right: {
              side: "right",
              recourse: ["lean"],
              stages: [
                {
                  type: "goal",
                  start: "handsPlaced",
                  end: "end",
                  touch: true,
                  goal: {
                    effector: { type: "hand", side: "right", surface: "palm" },
                    target: rightPalm,
                    align: "contact",
                    track: "frozen",
                  },
                },
              ],
            },
          };
        },
      }],
    }),
    clock,
  );
}
