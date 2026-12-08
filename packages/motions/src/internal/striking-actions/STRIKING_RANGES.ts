import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The striking laws' own quantities, each a cited novice-to-elite range read
 * through `AutoMovieMotionHumanVariation.quantity`.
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
 * - `footSide`, `kickDelivery`, `kickRecoil`, `kickPeak`: a side kick's
 *   launch to contact (Pieter and Pieter 1995), a round kick's preparation,
 *   chamber and extension, its recoil and its peak foot speed (Gavagan and
 *   Sayers 2017).
 * - `kneePeak`: a knee strike's peak knee speed, near half the round kick's
 *   foot speed (provisional).
 * - `kickPivot`, `kickHeel`: the round kick's support foot turned outward on
 *   its ball, as a share of the support hip's outward rotation, and its heel
 *   raised over it in degrees, more at elite skill (provisional). The pivot's
 *   shares keep the two-spread envelope of both draws (about 1.57 times the
 *   nominal at novice, 1.23 at elite) inside the hip's range.
 *
 * - `defendMovement`: a defence's limb or head moving from its start to its
 *   set place, 0.30 s at novice to 0.20 s at elite (provisional).
 *
 * Every time scatters between repeats by a coefficient of variation of 7 % at
 * novice to 2.5 % at elite, the spread of repeated movement times that
 * narrows with practice (Schmidt et al. 1979, the impulse-variability model;
 * the striking values provisional, missing: a measured repeat-to-repeat
 * variability of punch and kick times by skill).
 */
export const STRIKING_RANGES = {
  punchDelivery: {
    key: "punch.delivery",
    novice: 0.31 * 1.06,
    elite: 0.31,
    unit: "s",
    scatter: [0.07, 0.025],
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
    scatter: [0.07, 0.025],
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
    scatter: [0.07, 0.025],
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
    scatter: [0.07, 0.025],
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
  footSide: {
    key: "footStrike.side",
    novice: 0.77 * 1.06,
    elite: 0.77,
    unit: "s",
    scatter: [0.07, 0.025],
    axis: "speed",
    source: {
      type: "cited",
      citation:
        "Pieter and Pieter 1995: a side kick's 0.70 to 0.84 s execution, its middle; novices slower by the kick's 1.06 (Gavagan and Sayers 2017)",
    },
  },
  kickDelivery: {
    key: "kick.delivery",
    novice: (0.074 + 0.25 * 1.02) * 1.06,
    elite: 0.074 + 0.25 * 1.02,
    unit: "s",
    scatter: [0.07, 0.025],
    axis: "speed",
    source: {
      type: "cited",
      citation:
        "Gavagan and Sayers 2017: a round kick's 0.074 s preparation and its chamber and extension, 25 % of the 1.02 s execution; 1.06 times slower at novice",
    },
  },
  kickRecoil: {
    key: "kick.recoil",
    novice: 0.65 * 1.4,
    elite: 0.65,
    unit: "s",
    scatter: [0.07, 0.025],
    axis: "recovery",
    source: {
      type: "cited",
      citation: "Gavagan and Sayers 2017: a round kick's 0.65 s recoil, 1.4 times slower at novice",
    },
  },
  kickPeak: {
    key: "kick.peak",
    novice: 6.5,
    elite: 14.3,
    unit: "m/s",
    axis: "speed",
    source: {
      type: "cited",
      citation: "Gavagan and Sayers 2017: a round kick's peak foot speed; the novice end provisional",
    },
  },
  kneePeak: {
    key: "knee.peak",
    novice: 3.5,
    elite: 7,
    unit: "m/s",
    axis: "speed",
    source: {
      type: "provisional",
      missing:
        "a measured peak knee speed of a straight knee strike by skill; set near half the round kick's foot speed, the knee lying near the leg's middle",
    },
  },
  kickPivot: {
    key: "kick.pivot",
    novice: 0.55,
    elite: 0.8,
    unit: "",
    scatter: [0.2, 0.08],
    axis: "path",
    source: {
      type: "provisional",
      missing:
        "a measured support-foot turn of the round kick by skill; coaching texts turn the heel toward the target, novices less",
    },
  },
  kickHeel: {
    key: "kick.heel",
    novice: 15,
    elite: 30,
    unit: "degrees",
    scatter: [0.2, 0.08],
    axis: "path",
    source: {
      type: "provisional",
      missing:
        "a measured support heel rise of the round kick by skill; coaching texts rise onto the ball, novices flatter",
    },
  },
  defendMovement: {
    key: "defend.movement",
    novice: 0.3,
    elite: 0.2,
    unit: "s",
    scatter: [0.07, 0.025],
    axis: "timing",
    source: {
      type: "provisional",
      missing:
        "a measured movement time of a boxing cover, block or slip by skill, from its start to the guard set",
    },
  },
} as const satisfies Record<string, IAutoMovieMotionHumanVariation.IRange>;
