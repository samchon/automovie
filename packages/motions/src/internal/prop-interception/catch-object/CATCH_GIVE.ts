import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * How far the hands give with the object after contact, metres: a novice's
 * short, stiff give and an elite's longer cushioning stroke, scattered from
 * catch to catch (provisional).
 */
export const CATCH_GIVE: IAutoMovieMotionHumanVariation.IRange = {
  key: "catch.give",
  novice: 0.06,
  elite: 0.12,
  unit: "m",
  scatter: [0.2, 0.06],
  source: {
    type: "provisional",
    missing: "the give distance of a two-handed ball catch by catching skill",
  },
};
