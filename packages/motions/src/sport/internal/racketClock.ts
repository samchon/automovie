import type {
  AutoMovieMotionHumanRacketPosition,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRacket,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/*
 * A solo racket or golf position's timetable: into the position in 0.6 s, the
 * stroke (the split step's hop, the golf address's settling in 1.2 s, the ready
 * position's 0.3 s), the held position and the 0.6 s return. The manner's hold
 * scales the held span and its tempo the rest, except a split step's hop, whose
 * flight the tempo cannot slow.
 * Parameter context: The occurrence and its manner.
 * Parameter kind: The position.
 * Parameter hold: Seconds the position is held.
 * Returns: The named phases.
 */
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
