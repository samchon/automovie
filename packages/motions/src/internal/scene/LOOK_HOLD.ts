import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

// The Everyday look's two-fixation dwell (Henderson 2003, Trends Cogn Sci 7:498).
export const LOOK_HOLD: IAutoMovieMotionHumanVariation.IRange = {
  key: "look.hold",
  novice: 0.6,
  elite: 0.6,
  unit: "s",
  axis: "timing",
  scatter: [0.3, 0.3],
  source: {
    type: "provisional",
    missing:
      "how long a bystander's orienting gaze dwells on what drew it, from eye tracking",
  },
};
