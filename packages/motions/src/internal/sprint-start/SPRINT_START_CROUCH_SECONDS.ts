import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The seconds to lower from standing into the set, read at the runner's
 * timing skill: a novice settles over 1.8 s, an elite over 1.3 s, a novice's
 * take straying 12 % and an elite's 5 %, half of it the runner's own habit.
 * All provisional until measured.
 */
export const SPRINT_START_CROUCH_SECONDS: IAutoMovieMotionHumanVariation.IRange = {
  key: "athletics.crouch",
  novice: 1.8,
  elite: 1.3,
  unit: "s",
  axis: "timing",
  scatter: [0.12, 0.05],
  source: {
    type: "provisional",
    missing:
      "the seconds from standing behind the blocks to the settled set position for novice and elite sprinters, and their take-to-take spread",
  },
};
