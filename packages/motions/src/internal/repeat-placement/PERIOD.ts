import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The cycle-to-cycle period of a repeated stroke as a share of the mean, all
 * of it trial to trial.
 */
export const PERIOD: IAutoMovieMotionHumanVariation.IRange = {
  key: "repeat.period",
  novice: 1,
  elite: 1,
  unit: "",
  axis: "timing",
  source: {
    type: "provisional",
    missing:
      "the cycle-to-cycle period CV of a repeated hand stroke for a novice and an elite",
  },
  scatter: [0.06, 0.02],
  style: 0,
};
