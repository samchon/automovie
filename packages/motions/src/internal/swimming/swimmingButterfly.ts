import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanBase,
  type AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanSwimming } from "../../templates/activity/sport/AutoMovieMotionHumanSwimming";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { SURFACE_SWIM_CUTS } from "../surface-swim/SURFACE_SWIM_CUTS";
import { admitSurfaceSwimEntry } from "../surface-swim/admitSurfaceSwimEntry";
import { compileSwimmingButterfly } from "./compileSwimmingButterfly";

/**
 * Perform whole bilateral butterfly cycles in place on a level water plane.
 */
export function swimmingButterfly(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSwimming.IButterfly>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const entered: ReturnType<typeof admitSurfaceSwimEntry> = admitSurfaceSwimEntry(
    context,
  );
  if (!entered.success) return entered;
  const request: IAutoMovieMotionHumanBase.IMeasureSwim = {
    ...context.params,
    stroke: "butterfly",
  };
  const measured: ReturnType<typeof AutoMovieMotionHumanBase.measureSwim> = AutoMovieMotionHumanBase.measureSwim(
    context,
    request,
  );
  if (!measured.success) return withContactWarnings(measured, entered);
  return withContactWarnings(
    compileSwimmingButterfly(context, {
      lengths: { stroke: measured.value.duration },
      operands: [
        { type: "swim", props: { ...request, start: "start", end: "end" } },
      ],
      interrupts: SURFACE_SWIM_CUTS,
    }),
    entered,
    measured,
  );
}
