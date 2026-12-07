import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanSit, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanBase, AutoMovieMotionHumanPhases, AutoMovieMotionHumanAuthoring, AutoMovieMotionHumanCut } from "../../authoring/index";

/**
 * Lowers the performer onto a chair, bench or stool and holds the seat.
 */
export function seatedTransitionsSit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
): IAutoMovieMotionHumanPrepared {
  const seating: IAutoMovieMotionHumanBase.IPreparedSeating =
    AutoMovieMotionHumanBase.prepareSeating(context, context.params);
  const phases: IAutoMovieMotionHumanPhases<"sit" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "sit", length: seating.end, fixed: true, event: false },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: seating.part,
    parts: [],
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "stand",
          window: { start: 0, end: "commit" },
          blend: "deliberate",
        },
        {
          target: "rise",
          window: { start: "seatContact", end: 1 },
          blend: "deliberate",
        },
        { target: "shift", window: { start: "seated", end: 1 } },
      ],
    }),
    ...(seating.decisive === undefined ? {} : { decisive: seating.decisive }),
  });
}
