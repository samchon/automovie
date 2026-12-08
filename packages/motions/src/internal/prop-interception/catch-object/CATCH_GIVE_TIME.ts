import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * How long the give takes, seconds: shorter and more variable for a novice,
 * longer and steadier for an elite (provisional).
 */
export const CATCH_GIVE_TIME: IAutoMovieMotionHumanVariation.IRange = {
  key: "catch.giveTime",
  novice: 0.11,
  elite: 0.17,
  unit: "s",
  axis: "timing",
  scatter: [0.2, 0.06],
  source: {
    type: "provisional",
    missing: "the time a two-handed ball catch's give takes by catching skill",
  },
};
