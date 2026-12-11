import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";

/**
 * Place and release the held brick after its timed bedding dwell.
 *
 * @see https://stacks.cdc.gov/view/cdc/217924/cdc_217924_DS1.pdf#page=50
 */
export function prepareHumanBrickPlacement(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ISetBrick>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    brick, side, beddingSite, course, approachSeconds, bedSeconds,
    withdrawSeconds,
  }: AutoMovieMotionHumanTasks.ISetBrick = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "bedded" | "released" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: approachSeconds, fixed: true, event: false },
      { name: "bedded", length: bedSeconds, fixed: true },
      { name: "released", length: withdrawSeconds, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.place(context, {
        phases,
        prop: brick,
        side,
        via: beddingSite,
        target: { type: "rest", on: course },
        freedom: { type: "fixed" },
        start: "start",
        time: "bedded",
        holdEnd: "released",
        end: "end",
      }),
    ],
    decisive: "bedded",
  });
}
