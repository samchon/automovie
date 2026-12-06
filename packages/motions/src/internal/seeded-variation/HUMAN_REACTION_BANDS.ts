import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Generic reaction bands for sight, sound, and touch.
 *
 * The bands use the same values across skill (Kida, Oda and Matsumura 2005).
 * Sound and touch use each sense's ratio to the measured visual band and
 * retain its scatter. Each sense has a separate style key.
 */
export const HUMAN_REACTION_BANDS: Readonly<
  Required<IAutoMovieMotionHumanVariation.IReactions>
> = {
  seen: {
    key: "variation.reaction.seen",
    novice: 0.213,
    elite: 0.213,
    unit: "s",
    source: {
      type: "cited",
      citation:
        "Woods et al. 2015, Front Hum Neurosci 9:131, Tables 1 and 2: simple visual reaction time 213 ms corrected for hardware delay, intersubject SD 26.8 ms and intraindividual CV 17.1 % of a 230.8 ms raw mean, so a scatter of sqrt(0.116^2 + 0.171^2) = 0.207 with a style share of 0.116^2 / 0.207^2 = 0.31",
    },
    axis: "reaction",
    scatter: [0.207, 0.207],
    style: 0.31,
  },
  heard: {
    key: "variation.reaction.heard",
    novice: 0.183,
    elite: 0.183,
    unit: "s",
    source: {
      type: "cited",
      citation:
        "the seen band times 284 / 331 = 0.858, the auditory to visual simple reaction time of the same 14 subjects (Shelton and Kumar 2010, Neurosci Med 1:30, section 4)",
    },
    axis: "reaction",
    scatter: [0.207, 0.207],
    style: 0.31,
  },
  touch: {
    key: "variation.reaction.touch",
    novice: 0.197,
    elite: 0.197,
    unit: "s",
    source: {
      type: "cited",
      citation:
        "the seen band times 271.3 / 292.8 = 0.927, the tactile to visual single-stimulus simple reaction time of the same 18 subjects (Forster et al. 2002, Exp Brain Res 143:480, Table 1)",
    },
    axis: "reaction",
    scatter: [0.207, 0.207],
    style: 0.31,
  },
};
