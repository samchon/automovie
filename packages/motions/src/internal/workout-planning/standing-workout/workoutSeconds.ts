import type {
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
 * seconds stays exactly zero.
 */
export function workoutSeconds(
  kind: string,
  leg: string,
  seconds: number,
): number | IAutoMovieMotionHumanPhasesRanged {
  return seconds === 0
    ? seconds
    : {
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
}
