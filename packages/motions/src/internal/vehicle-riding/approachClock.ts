import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/index";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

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
        length: HumanMotionBound.above(
          "approach",
          approach,
          0,
          "s",
        ),
        fixed: true,
      },
      {
        name: cue,
        length: HumanMotionBound.above(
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
