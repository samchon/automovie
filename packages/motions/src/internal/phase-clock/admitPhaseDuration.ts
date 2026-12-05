import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Seconds given for a phase, refused on its axis when negative. */
export function admitPhaseDuration(axis: string, length: number): number {
  if (!(length >= 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: length,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
      reason: `a phase lasts ${length} s`,
      fix: "give the phase a length of 0 or more seconds",
    });
  return length;
}
