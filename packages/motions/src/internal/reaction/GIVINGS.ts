import { FACES } from "../expression/FACES";
import type { IGiving } from "./IGiving";

/** Ways to give by their names. All degrees, lengths and seconds are chosen. */
export const GIVINGS = {
  /** From a fright: the neck bows and both fists come before the cheeks. */
  flinch: { lean: 12, goes: 0.06, bends: { "neck.flexion": 8 }, hands: "guardFace", face: FACES.startled, times: [0.2, 0.1, 0.4] },

  /** After a hand that has the trunk. */
  pulled: { lean: 14, goes: 0.06, times: [0.25, 0.2, 0.35] },

  /** Below something: the hips go down and back, and both palms bear on the thighs. */
  duck: { lean: 18, goes: -0.18, sinks: 0.38, hands: "handsOnThighs", times: [0.3, 0.4, 0.35] },

  /** Against a hit that is seen to come: lower, and toward it with both palms. */
  brace: { lean: 10, goes: 0.04, sinks: 0.11, bends: { "neck.flexion": 6 }, hands: "wardOff", face: FACES.determined, times: [0.3, 0.6, 0.6] },

  /** By a blow on the trunk: the hips are driven along and the chest stays behind. */
  rocked: { lean: -6, goes: 0.07, sinks: 0.02, times: [0.35, 0.05, 1.1] },
} as const satisfies Record<string, IGiving>;
