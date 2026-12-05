import type { IAutoMovieMotionHumanSurface, IAutoMovieMotionHumanBody } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit a skate's blade edge and any extra step.
 *
 * Allow an edge within 90 degrees in either direction. The step's window
 * must stay within the glide duration. Its offset must stay within a leg
 * length and its clearance must be positive and within that same limit.
 */
export function admitHumanIceGlide(
  params: Pick<
    IAutoMovieMotionHumanSurface.ISkateParams,
    "edge" | "step" | "duration"
  >,
  measure: Pick<IAutoMovieMotionHumanBody["measure"], "thigh" | "shank">,
): void {
  const { edge, step } = params;
  if (edge !== undefined)
    AutoMovieMotionHumanRefusal.Bound.within("edge.degrees", edge.degrees, -90, 90, "deg");
  if (step === undefined) return;
  AutoMovieMotionHumanRefusal.Bound.least(
    "step.window.start",
    step.window.start,
    0,
    "s",
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "step.window.end",
    step.window.end,
    step.window.start,
    params.duration,
    "s",
    "minimum",
  );
  const span: number = measure.thigh + measure.shank;
  AutoMovieMotionHumanRefusal.Bound.within(
    "step.offset.x",
    step.offset.x,
    -span,
    span,
    "m",
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "step.offset.z",
    step.offset.z,
    -span,
    span,
    "m",
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "step.clearance",
    step.clearance,
    0,
    span,
    "m",
    "minimum",
  );
}
