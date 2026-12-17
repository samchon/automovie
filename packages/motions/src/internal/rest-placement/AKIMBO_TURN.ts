import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * How far an akimbo hand's fingers turn down from forward along the iliac
 * crest. Akimbo is not trained, so the value holds at every skill.
 *
 * On the small woman and the average man, every thumb and hand segment stays
 * within the skin from 10 to 45 degrees, and two spreads of habit and two of
 * occasion reach 11 to 39. Unturned, the average man's thumb base sinks 10.6 mm
 * into the pelvis, past the skin's 10 mm. At 60 degrees the heel of the hand
 * sinks 12 mm.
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
      "the turn of an akimbo hand on the iliac crest and its spread between and within people; 10 to 45 degrees is the measured band where the fixture bodies' thumbs and hands stay within the skin",
  },
};
