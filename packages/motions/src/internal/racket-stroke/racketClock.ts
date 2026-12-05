import type {
  AutoMovieMotionHumanRacketPosition,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRacket,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/** Prepare the racket phrase clock from its stance kind and hold in seconds. */
export function racketClock(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRacket.IParams>,
  kind: AutoMovieMotionHumanRacketPosition,
  hold: number,
): IAutoMovieMotionHumanPhases<string> {
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "preparation", length: 0.6, event: false },
      { name: "ready", length: 0 },
      {
        name: "strokeStart",
        length: kind === "golfAddress" ? 1.2 : 0.3,
        fixed: kind === "splitStep",
      },
      { name: "stroke", length: 0 },
      { name: "strokeEnd", length: hold, still: true },
      { name: "relax", length: 0.6 },
    ],
    manner: context.params.manner,
  });
}
