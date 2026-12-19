import type {
  IAutoMovieMotionHumanPhasesPart,
  IAutoMovieMotionHumanPhasesRanged,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

const SCATTER: readonly [number, number] = [0.1, 0.04];

const SOURCE: IAutoMovieMotionHumanVariation.IRange["source"] = {
  type: "provisional",
  missing:
    "the repetition-to-repetition spread of a leg's seconds in novice and trained lifters at a prescribed tempo",
};

/**
 * The seconds of one moving leg of a repeated exercise, its own trial each time.
 *
 * A workout's tempo is prescribed rather than learned, so every skill keeps the
 * same nominal pace. A novice's repetitions stray 10 % from it and an elite's
 * 4 %, half of it the performer's own habit (provisional). A leg of zero
 * seconds stays exactly zero. A leg that takes a share of a tempo's seconds
 * keeps its own trial.
 */
export function workoutSeconds(
  kind: string,
  leg: string,
  seconds: number,
  share?: number,
): number | IAutoMovieMotionHumanPhasesRanged | IAutoMovieMotionHumanPhasesPart {
  if (seconds === 0) return seconds;
  const ranged: IAutoMovieMotionHumanPhasesRanged = {
    type: "range",
    range: {
      key: `workout.${kind}.${leg}`,
      novice: seconds,
      elite: seconds,
      unit: "s",
      axis: "timing",
      scatter: SCATTER,
      source: SOURCE,
    },
  };
  return share === undefined ? ranged : { type: "part", of: ranged, share };
}
