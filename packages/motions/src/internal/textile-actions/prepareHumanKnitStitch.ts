import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrace,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";

/**
 * Stage the working needle relative to the resting needle's frame.
 *
 * @see https://media.craftyarncouncil.com/?q=node%2F313
 */
export function prepareHumanKnitStitch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IKnitStitch>,
): IAutoMovieMotionHumanPrepared {
  const {
    needle, tip, restingNeedle, ready, inserted, wrapped, drawn, slipped,
    insertSeconds, wrapSeconds, drawSeconds, slipSeconds, side, digits,
  }: AutoMovieMotionHumanTasks.IKnitStitch = context.params;
  const phases: IAutoMovieMotionHumanPhases<AutoMovieMotionHumanTasks.KnitInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "insert", length: insertSeconds, fixed: true, event: false },
        { name: "inserted", length: wrapSeconds, fixed: true },
        { name: "wrapped", length: drawSeconds, fixed: true },
        { name: "drawn", length: slipSeconds, fixed: true },
        { name: "slipped", length: 0, fixed: true },
      ],
    });
  const ratio: (time: number) => number = phases.linear("start", "end");
  const trace: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrace.along(context, {
      phases,
      start: "start",
      end: "end",
      frame: restingNeedle,
      effector: { type: "held", prop: needle, site: tip },
      path: {
        type: "polyline",
        points: [ready, inserted, wrapped, drawn, slipped],
      },
      ratios: [
        0,
        ratio(phases.time("inserted")),
        ratio(phases.time("wrapped")),
        ratio(phases.time("drawn")),
        1,
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      trace,
      AutoMovieMotionHumanHand.sequence(
        AutoMovieMotionHumanAuthoring.over(context, [trace]),
        { phases, side, prop: needle, keys: digits },
      ),
    ],
    decisive: "drawn",
  });
}
