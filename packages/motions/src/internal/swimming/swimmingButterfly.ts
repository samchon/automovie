import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBaseSwum,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanSwimming } from "../../sport/AutoMovieMotionHumanSwimming";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { SURFACE_SWIM_CUTS } from "../surface-swim/SURFACE_SWIM_CUTS";

/**
 * Perform whole bilateral butterfly cycles in place on a level water plane.
 */
export function swimmingButterfly(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSwimming.IButterfly>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["immersed"]);
  AutoMovieMotionHumanEntry.free(context, { side: "left", axis: "leftHand" });
  AutoMovieMotionHumanEntry.free(context, {
    side: "right",
    axis: "rightHand",
  });
  const request: IAutoMovieMotionHumanBase.IMeasureSwim = {
    ...context.params,
    stroke: "butterfly",
  };
  const { duration }: IAutoMovieMotionHumanBaseSwum =
    requireHumanValidation(
      AutoMovieMotionHumanBase.measureSwim(context, request),
    );
  const phases: IAutoMovieMotionHumanPhases<"start" | "stroke" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "stroke", length: duration, fixed: true, event: false }],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.swim(context, {
      ...request,
      phases,
      start: "start",
      end: "end",
    }),
    parts: [],
    family: "swim",
    interrupts: SURFACE_SWIM_CUTS,
  });
}
