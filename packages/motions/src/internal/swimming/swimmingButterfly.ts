import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanSwimming } from "../../sport/AutoMovieMotionHumanSwimming";
import { admitSurfaceSwimEntry } from "../surface-swim/admitSurfaceSwimEntry";
import { SURFACE_SWIM_CUTS } from "../surface-swim/SURFACE_SWIM_CUTS";

/**
 * Perform whole bilateral butterfly cycles in place on a level water plane.
 */
export function swimmingButterfly(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSwimming.IButterfly>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const entered: ReturnType<typeof admitSurfaceSwimEntry> = admitSurfaceSwimEntry(context);
  if (!entered.success) return entered;
  const request: IAutoMovieMotionHumanBase.IMeasureSwim = {
    ...context.params,
    stroke: "butterfly",
  };
  const measured = AutoMovieMotionHumanBase.measureSwim(context, request);
  if (!measured.success) return measured;
  const { duration }: typeof measured.value = measured.value;
  const phases: IAutoMovieMotionHumanPhases<"start" | "stroke" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "stroke", length: duration, fixed: true, event: false }],
    });
  const stroke = AutoMovieMotionHumanBase.swim(context, {
      ...request,
      phases,
      start: "start",
      end: "end",
  });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: measured.warnings === undefined ? stroke : {
      ...stroke, warnings: [...measured.warnings, ...(stroke.warnings ?? [])],
    },
    parts: [],
    family: "swim",
    interrupts: SURFACE_SWIM_CUTS,
  });
}
