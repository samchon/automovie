import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/index";
import { AutoMovieMotionHumanRefusal } from "../../law/index";

/** Place the approach and retained contact on the action clock. */
export function approachClock<Cue extends string>(
  context: IAutoMovieMotionHumanActionContext,
  approach: number,
  duration: number,
  cue: Cue,
): IAutoMovieMotionHumanPhases<"start" | "end" | "approach" | Cue> {
  return AutoMovieMotionHumanPhases.sequence<"approach" | Cue>(context, {
    phases: [
      {
        name: "approach",
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "approach",
          approach,
          0,
          "s",
        ),
        fixed: true,
      },
      {
        name: cue,
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "duration",
          duration,
          0,
          "s",
        ),
        fixed: true,
      },
    ],
  });
}
