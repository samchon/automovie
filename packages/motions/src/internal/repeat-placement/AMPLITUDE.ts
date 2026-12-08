import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The cycle-to-cycle amplitude of a repeated stroke as a share of its nominal
 * extent: nominal for every performer, scattered 12 % for a novice and 3 % for
 * an elite, all of it trial to trial.
 */
export const AMPLITUDE: IAutoMovieMotionHumanVariation.IRange = {
  key: "repeat.amplitude",
  novice: 1,
  elite: 1,
  unit: "",
  source: {
    type: "cited",
    citation:
      "Bril, Rein, Nonaka, Wenban-Smith and Dietrich 2010, J Exp Psychol Hum Percept Perform 36(4):825-839, amplitude CV of experts and novices",
  },
  scatter: [0.12, 0.03],
  style: 0,
};
