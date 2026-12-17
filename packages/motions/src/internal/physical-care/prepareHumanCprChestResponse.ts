import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPhases,
  type AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { compileCprChestResponse } from "./compileCprChestResponse";

/**
 * Read the live pressing frame over the casualty's chest response window.
 *
 * @see https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support-
 */
export function prepareHumanCprChestResponse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ICprChestResponse>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { by, depth, seconds }: AutoMovieMotionHumanTasks.ICprChestResponse = context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"compressionWindow">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "compressionWindow", length: seconds, fixed: true }],
    });
  if (!clock.success) return clock;
  return withContactWarnings(
    compileCprChestResponse(context, {
      clocks: [clock.value],
      operands: [
        {
          type: "bearingCompress",
          props: {
            site: { type: "site", site: "sternum" },
            by,
            depth,
            start: "compressionWindow",
            end: "end",
          },
        },
      ],
    }),
    clock,
  );
}
