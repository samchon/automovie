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
import { CHOPSTICK_PINCH } from "./CHOPSTICK_PINCH";
import type { HumanChopstickPinchPhase } from "./HumanChopstickPinchPhase";

/**
 * Stage one timed pinch with the held chopsticks.
 *
 * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC6938489/
 */
export function prepareHumanChopstickPinch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IPinchChopsticks>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { chopsticks, side, indexSite, pinchSeconds, dwellSeconds, openSeconds }: AutoMovieMotionHumanUtensilTasks.IPinchChopsticks =
    context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<HumanChopstickPinchPhase>> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "closing", length: pinchSeconds, fixed: true, event: false },
        { name: "pinched", length: dwellSeconds, fixed: true },
        { name: "opening", length: openSeconds, fixed: true },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | HumanChopstickPinchPhase | "end"> = clock.value;
  return CHOPSTICK_PINCH(context, {
    clocks: [phases],
    operands: [
      {
        type: "custodyCarry",
        props: { prop: chopsticks, sides: [side], start: "start", end: "end" },
      },
      {
        type: "handDriveHeld",
        props: {
          prop: chopsticks,
          side,
          by: { digit: "index", site: indexSite },
          start: "start",
          time: "pinched",
          holdEnd: "opening",
          end: "end",
        },
      },
    ],
  });
}
