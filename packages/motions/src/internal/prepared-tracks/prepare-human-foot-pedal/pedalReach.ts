import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Diagnose a pedal placement the requested rocker cannot follow. */
export function pedalReach(site: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "target",
    value: site,
    reason,
    fix: "stage the ball on the released plate and place the heel or ankle within reach of the stroke",
  });
}
