import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Relative stair-step durations, with skill-dependent scatter. */
export const STAIR_STEP: IAutoMovieMotionHumanVariation.IRange = {
  key: "stairs.step",
  novice: 1,
  elite: 1,
  unit: "",
  source: {
    type: "provisional",
    missing:
      "the step-to-step variability of stair stepping time by skill; level walking's stride time varies by a few per cent (Hausdorff 2005)",
  },
  axis: "timing",
  scatter: [0.06, 0.03],
  style: 0,
};
