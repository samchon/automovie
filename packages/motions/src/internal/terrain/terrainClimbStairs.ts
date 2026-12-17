import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClimbStairs,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareClimbStairs } from "./prepareClimbStairs";

/**
 * Climb a flight of stairs up or down from standing before its first
 * nosing, ending with both feet on the last tread.
 */
export function terrainClimbStairs(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClimbStairs.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { manner, ...flight }: IAutoMovieMotionHumanClimbStairs.IParams =
    context.params;
  const measured: ReturnType<typeof AutoMovieMotionHumanStep.climbing> =
    AutoMovieMotionHumanStep.climbing(context, flight);
  if (!measured.success) return measured;
  const climbed: typeof measured.value = measured.value;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"climb" | "arrived">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "climb", length: climbed.duration, event: false },
        { name: "arrived", length: climbed.settle },
      ],
    });
  if (!clock.success) return withContactWarnings(clock, measured);
  return withContactWarnings(prepareClimbStairs(context, {
    clocks: [clock.value],
    operands: [{ type: "stepClimb", props: { ...flight, end: "arrived" } }],
    // A hand on the rail is the rail's; the other arm stays free.
    ...(flight.rail === undefined
      ? { yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"] }
      : flight.rail.hand === "left"
        ? { yields: ["head", "rightArm", "rightHand"] }
        : { yields: ["head", "leftArm", "leftHand"] }),
  }), measured, clock);
}
