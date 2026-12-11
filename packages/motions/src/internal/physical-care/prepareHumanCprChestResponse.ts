import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanBearing,
  AutoMovieMotionHumanPhases,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";

/**
 * Read the live pressing frame over the casualty's chest response window.
 *
 * @see https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support-
 */
export function prepareHumanCprChestResponse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ICprChestResponse>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError> {
  const { by, depth, seconds }: AutoMovieMotionHumanTasks.ICprChestResponse = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "compressionWindow" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "compressionWindow", length: seconds, fixed: true }],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.lie(context, { phases });
  const response = AutoMovieMotionHumanBearing.compress(context, {
    phases,
    site: { type: "site", site: "sternum" },
    by,
    depth,
    start: "compressionWindow",
    end: "end",
  });
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: response.success ? phases : { ...phases, events: () => [] },
    base,
    parts: response.success ? [response.value] : [],
  });
  return { ...response, value };
}
