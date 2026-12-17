import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { DRILL } from "./DRILL";
import type { DrillPhase } from "./DrillPhase";

/**
 * Stage trigger travel and material bit feed on the same clock.
 *
 * @see https://www.bosch-professional.com/binary/manualsmedia/o479476v21_160992A9WR_202408.pdf#page=12
 */
export function prepareHumanDrill(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IDrill>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    drill: tool, side, trigger, bit, work, ready, depth, squeezeSeconds,
    feedSeconds, withdrawSeconds, releaseSeconds,
  }: AutoMovieMotionHumanUtensilTasks.IDrill = context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<DrillPhase>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "squeeze", length: squeezeSeconds, fixed: true, event: false },
        { name: "feed", length: feedSeconds, fixed: true },
        { name: "fed", length: withdrawSeconds, fixed: true },
        { name: "withdrawn", length: releaseSeconds, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | DrillPhase | "end"> = clock.value;
  const ratio: (seconds: number) => number = phases.linear("feed", "withdrawn");
  return DRILL(context, {
    clocks: [phases],
    operands: [
      {
        type: "custodyCarry",
        props: { prop: tool, sides: [side], start: "start", end: "end" },
      },
      {
        type: "handDriveHeld",
        props: {
          prop: tool,
          side,
          by: { digit: "index", site: trigger },
          start: "start",
          time: "feed",
          holdEnd: "withdrawn",
          end: "end",
        },
      },
      {
        type: "traceAlong",
        // The feed share is read only once the trigger is driven.
        get props(): IAutoMovieMotionHumanPartTraceAlong<"start" | DrillPhase | "end">["props"] {
          return {
            start: "feed",
            end: "withdrawn",
            frame: work,
            effector: { type: "held", prop: tool, site: bit },
            path: { type: "polyline", points: [ready, depth, ready] },
            ratios: [0, ratio(phases.time("fed")), 1],
          };
        },
      },
    ],
  });
}
