import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/*
 * The striking laws' own quantities, each a cited novice-to-elite range read
 * through `AutoMovieMotionHumanVariation.quantity`, and the fighting stance's
 * angles.
 *
 * - `punchDelivery`: a lone rear straight's delivery, launch to contact,
 *   0.310 s for elite boxers (Cheraghi et al. 2014), 6 % slower for novices
 *   (Vagner et al. 2023).
 * - `punchAlternating`, `punchSame`: a punch after another's contact reaches
 *   its own 0.35 s later when the hands alternate and 0.45 s when it is the
 *   same hand (Piorkowski et al. 2011), slower for novices by the delivery's
 *   ratio.
 * - `punchRecovery`: the return to the guard, one alternating interval at
 *   elite skill and 1.4 times it at novice (the kickboxing recoil ratio,
 *   Gavagan and Sayers 2017).
 * - `punchPeak`: the fist's peak speed, 7.162 m/s for elite boxers (Liu et
 *   al. 2022) and 3.2 m/s for novices (provisional).
 */
export const STRIKING_RANGES = {
  punchDelivery: {
    key: "punch.delivery",
    novice: 0.31 * 1.06,
    elite: 0.31,
    unit: "s",
    axis: "speed",
    source: {
      type: "cited",
      citation:
        "Cheraghi et al. 2014: an elite rear straight's 0.310 s; Vagner et al. 2023: novices 6 % slower",
    },
  },
  punchAlternating: {
    key: "punch.interval.alternating",
    novice: 0.35 * 1.06,
    elite: 0.35,
    unit: "s",
    axis: "speed",
    source: {
      type: "cited",
      citation: "Piorkowski et al. 2011: 0.35 s between alternating punches",
    },
  },
  punchSame: {
    key: "punch.interval.same",
    novice: 0.45 * 1.06,
    elite: 0.45,
    unit: "s",
    axis: "speed",
    source: {
      type: "cited",
      citation: "Piorkowski et al. 2011: 0.45 s between punches of one hand",
    },
  },
  punchRecovery: {
    key: "punch.recovery",
    novice: 0.35 * 1.4,
    elite: 0.35,
    unit: "s",
    axis: "recovery",
    source: {
      type: "cited",
      citation:
        "Piorkowski et al. 2011: a 0.35 s interval; Gavagan and Sayers 2017: a novice recoil 1.4 times an elite's",
    },
  },
  punchPeak: {
    key: "punch.peak",
    novice: 3.2,
    elite: 7.162,
    unit: "m/s",
    axis: "speed",
    source: {
      type: "cited",
      citation: "Liu et al. 2022: 7.162 m/s for elite boxers; the novice end provisional",
    },
  },
} as const satisfies Record<string, IAutoMovieMotionHumanVariation.IRange>;

/*
 * The striking discipline: every range above.
 */
export const STRIKING_DISCIPLINE: IAutoMovieMotionHumanVariation.IDiscipline = {
  name: "striking",
  ranges: Object.values(STRIKING_RANGES),
};

/*
 * The fighting stance's angles (IBA coaching manual p. 34 readings): the
 * body's turn from its line, and the rear toe's turn out of the line,
 * degrees.
 */
export const STRIKING_STANCE = {
  turn: 30,
  rearToe: 45,
} as const;
