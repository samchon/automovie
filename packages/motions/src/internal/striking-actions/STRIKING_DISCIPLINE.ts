import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { STRIKING_RANGES } from "./STRIKING_RANGES";

/**
 * The striking discipline: every striking law's own cited range
 * (`STRIKING_RANGES`), which its commands read through the context, and its
 * fault: `guard.drop`, the returning glove held low after a punch, at full
 * weight for a novice and none for an elite, shown in 60 % of a novice's
 * punches and 5 % of an elite's (provisional, missing: a measured rate of the
 * dropped guard by skill).
 */
export const STRIKING_DISCIPLINE: IAutoMovieMotionHumanVariation.IDiscipline = {
  name: "striking",
  ranges: Object.values(STRIKING_RANGES),
  faults: [
    {
      key: "guard.drop",
      weight: {
        key: "guard.drop.weight",
        novice: 1,
        elite: 0,
        unit: "",
        source: {
          type: "provisional",
          missing: "a measured depth of the dropped guard after a punch by skill",
        },
      },
      chance: {
        key: "guard.drop.chance",
        novice: 0.6,
        elite: 0.05,
        unit: "",
        source: {
          type: "provisional",
          missing: "a measured rate of the dropped guard after a punch by skill",
        },
      },
    },
  ],
};
