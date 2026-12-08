import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Provisional stick-tip height of a snare full stroke, by proficiency. */
export const PERCUSSION_STROKE_HEIGHT: IAutoMovieMotionHumanVariation.IRange = {
  key: "stickStrike.height",
  novice: 0.25,
  elite: 0.25,
  unit: "m",
  source: {
    type: "provisional",
    missing: "a measured stick-tip height of a snare full stroke",
  },
  // Bril et al. (2010) motivates the decline in scatter with tool-use skill.
  scatter: [0.12, 0.03],
};
