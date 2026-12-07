import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Fit the staged plank or downward dog to its four named contacts. */
export function prepareFloorWorkoutHold(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IFloorHold>,
): IAutoMovieMotionHumanPrepared {
  const { kind, approach, hold, palms, feet }: AutoMovieMotionHumanWorkout.IFloorHold = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "settle" | "supported" | "held" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "settle",
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "approach",
          approach,
          0,
          "s",
        ),
        event: false,
        fixed: true,
      },
      {
        name: "supported",
        length: AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s"),
        fixed: true,
      },
      { name: "held", length: 0 },
    ],
  });
  const point: "toe" | "sole" = kind === "plank" ? "toe" : "sole";
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases,
      contacts: [
        {
          effector: { type: "hand", side: "left", surface: "palm" },
          target: palms.left,
        },
        {
          effector: { type: "hand", side: "right", surface: "palm" },
          target: palms.right,
        },
        { effector: { type: "foot", side: "left", point }, target: feet.left },
        {
          effector: { type: "foot", side: "right", point },
          target: feet.right,
        },
      ],
      ends: "leaning",
    }),
    parts: [],
    decisive: "supported",
    interrupts: {},
  });
}
