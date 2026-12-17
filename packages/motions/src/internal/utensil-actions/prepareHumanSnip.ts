import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import type { HumanSnipPhase } from "./HumanSnipPhase";
import { SNIP } from "./SNIP";

/** Stage the scissors' open, close and repeat grip. */
export function prepareHumanSnip(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.ISnip>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { scissors, side, thumbRing, openSeconds, dwellSeconds, closeSeconds }: AutoMovieMotionHumanUtensilTasks.ISnip =
    context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<HumanSnipPhase>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "opening", length: openSeconds, fixed: true, event: false },
        { name: "opened", length: dwellSeconds, fixed: true },
        { name: "closing", length: closeSeconds, fixed: true },
        { name: "snipped", length: 0, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | HumanSnipPhase | "end"> = clock.value;
  return SNIP(context, {
    clocks: [phases],
    operands: [
      {
        type: "custodyCarry",
        props: { prop: scissors, sides: [side], start: "start", end: "end" },
      },
      {
        type: "handDriveHeld",
        props: {
          prop: scissors,
          side,
          by: { digit: "thumb", site: thumbRing },
          start: "start",
          time: "opened",
          holdEnd: "closing",
          end: "snipped",
        },
      },
    ],
  });
}
