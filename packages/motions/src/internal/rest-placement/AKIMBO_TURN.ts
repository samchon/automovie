import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * How far an akimbo hand's fingers turn down from forward along the iliac
 * crest. Akimbo is not trained, so the value holds at every skill.
 */
export const AKIMBO_TURN: IAutoMovieMotionHumanVariation.IRange = {
  key: "rest.hip.drop",
  novice: 25,
  elite: 25,
  unit: "degrees",
  scatter: [0.2, 0.2],
  source: {
    type: "provisional",
    missing:
      "the turn of an akimbo hand on the iliac crest and its spread between and within people; the bounds are the measured band where the fixture bodies' thumbs and hands stay within the skin",
  },
};
