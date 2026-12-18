import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** The speeds and times of a held blade, from a novice to an elite. */
export const BLADE_RANGES = {
  /** The point's peak speed in a lunge. */
  thrust: {
    key: "blade.thrust",
    novice: 2.6,
    elite: 3.2,
    unit: "m/s",
    axis: "speed",
    source: {
      type: "cited",
      citation:
        "Chen et al. 2017, PLoS ONE, a scoping review of fencing biomechanics",
    },
  },
  /** The edge's peak speed, under the 9.89 m/s 95th percentile of a knife slash. */
  cut: {
    key: "blade.cut",
    novice: 6,
    elite: 10,
    unit: "m/s",
    axis: "speed",
    source: {
      type: "provisional",
      missing:
        "a measured peak edge speed of a sword cut by skill; Bleetman, Watson and Horsfall 2003 measured a knife slash",
    },
  },
  /** How long a guard takes to set, slower for a novice by the recovery's 1.4. */
  guard: {
    key: "blade.guard",
    novice: 0.7,
    elite: 0.5,
    unit: "s",
    axis: "recovery",
    source: {
      type: "provisional",
      missing: "a measured time to set a sword guard",
    },
  },
} as const satisfies Record<string, IAutoMovieMotionHumanVariation.IRange>;
