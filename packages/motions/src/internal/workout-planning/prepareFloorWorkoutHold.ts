import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareFloorHoldSupport } from "./prepareFloorHoldSupport";

/** Fit the staged plank or downward dog to its four named contacts. */
export function prepareFloorWorkoutHold(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IFloorHold>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { kind, approach, hold, palms, feet }: AutoMovieMotionHumanWorkout.IFloorHold = context.params;
  for (const [axis, value, unit] of [
    ["approach", approach, "s"],
    ["hold", hold, "s"],
  ] as const) {
    const admitted: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      value,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit,
        open: "minimum",
      },
    );
    if (!admitted.success) return admitted;
  }
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"start" | "settle" | "supported" | "held" | "end">> = AutoMovieMotionHumanPhases.sequenceResult<"start" | "settle" | "supported" | "held" | "end">(
    context,
    {
      phases: [
        {
          name: "settle",
          length: approach,
          event: false,
          fixed: true,
        },
        {
          name: "supported",
          length: hold,
          fixed: true,
        },
        { name: "held", length: 0 },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "settle" | "supported" | "held" | "end"> = clock.value;
  const point: "toe" | "sole" = kind === "plank" ? "toe" : "sole";
  return withContactWarnings(
    prepareFloorHoldSupport(context, {
      clocks: [phases],
      operands: [
        {
          type: "support",
          props: {
            contacts: [
              {
                effector: { type: "hand", side: "left", surface: "palm" },
                target: palms.left,
              },
              {
                effector: { type: "hand", side: "right", surface: "palm" },
                target: palms.right,
              },
              {
                effector: { type: "foot", side: "left", point },
                target: feet.left,
              },
              {
                effector: { type: "foot", side: "right", point },
                target: feet.right,
              },
            ],
            ends: "leaning",
          },
        },
      ],
    }),
    clock,
  );
}
