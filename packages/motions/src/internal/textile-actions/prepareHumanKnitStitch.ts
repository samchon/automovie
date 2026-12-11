import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrace,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";
import { humanStrokeSideOf } from "../repeat-placement/humanStrokeSideOf";

/**
 * Stage the working needle relative to the resting needle's frame.
 *
 * @see https://media.craftyarncouncil.com/?q=node%2F313
 */
export function prepareHumanKnitStitch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IKnitStitch>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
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
  const trace: ReturnType<typeof AutoMovieMotionHumanTrace.along> =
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
  // The working hand keeps its needle through the stitch, and the hand that
  // holds the resting needle keeps it there.
  const carried: ReturnType<typeof AutoMovieMotionHumanCustody.carry>[] = [
    AutoMovieMotionHumanCustody.carry(context, { phases, prop: needle, sides: [side], start: "start", end: "end" }),
    ...(restingNeedle.type === "held"
      ? [
          AutoMovieMotionHumanCustody.carry(context, {
            phases,
            prop: restingNeedle.prop,
            sides: [humanStrokeSideOf(context, { type: "held", prop: restingNeedle.prop, site: tip })],
            start: "start",
            end: "end",
          }),
        ]
      : []),
  ];
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      ...carried,
      trace,
      // The fingers move on their own keys only when the author gives some;
      // without any, the grip holds as the carry set it.
      ...(!trace.success || digits.length === 0
        ? []
        : [
            readHumanValidation(context, () => AutoMovieMotionHumanHand.sequence(
              AutoMovieMotionHumanAuthoring.over(context, [trace.value]),
              { phases, side, prop: needle, keys: digits },
            )),
          ]),
    ],
    decisive: "drawn",
  });
}
