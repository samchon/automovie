import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Diagnose a missing or incompatible drive. */
export function plateRefusal(axis: string, value: string, fix: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason: "the pedal needs a fixed plate with one independently driven coordinate",
    fix,
  });
}
