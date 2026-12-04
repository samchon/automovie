import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { HUMAN_REACTION_BANDS } from "../../compose/internal/HUMAN_REACTION_BANDS";

/** Default movement and response ranges for each mechanism. */
export const HUMAN_VARIATION_MECHANISMS: Readonly<IAutoMovieMotionHumanVariation.IMechanismRanges> = {
  submovements: {
    key: "variation.impulse",
    novice: 0.012,
    elite: 0.004,
    unit: "s",
    source: {
      type: "provisional",
      missing:
        "the impulse variability constant k of Schmidt et al. 1979's k D / T measured for novices and elites of one task",
    },
    axis: "path",
  },
  freezing: {
    key: "variation.freezing",
    novice: 0.5,
    elite: 0,
    unit: "",
    source: {
      type: "provisional",
      missing:
        "the distal joints' excursion novices keep against elites' in one task (Vereijken et al. 1992 report the direction)",
    },
    axis: "sequencing",
  },
  lag: {
    key: "variation.lag",
    novice: 0,
    elite: 0.1,
    unit: "",
    source: {
      type: "provisional",
      missing:
        "the onset lag between consecutive segments of a kinetic chain as a share of the movement, by skill (Putnam 1993 reports the sequence)",
    },
    axis: "sequencing",
  },
  quietEye: {
    key: "variation.quietEye",
    novice: 0.357,
    elite: 0.972,
    unit: "s",
    source: {
      type: "cited",
      citation:
        "Vickers 1996, J Exp Psychol Hum Percept Perform 22:342, near-expert and expert basketball free throws",
    },
    axis: "anticipation",
  },
  anticipation: {
    key: "variation.anticipation",
    novice: 0.03,
    elite: 0.1,
    unit: "s",
    source: {
      type: "provisional",
      missing:
        "the onset of anticipatory postural adjustments before a voluntary movement by skill (Aruin and Latash 1995 place it about 50 ms before)",
    },
    axis: "anticipation",
  },
  intercept: {
    key: "variation.intercept",
    novice: 0.2,
    elite: 0.1,
    unit: "s",
    source: {
      type: "provisional",
      missing:
        "Fitts's intercept a for aimed reaching by novices and elites of one task (MacKenzie 1992 reports a for trained subjects only)",
    },
    axis: "speed",
  },
  slope: {
    key: "variation.slope",
    novice: 0.16,
    elite: 0.1,
    unit: "s",
    source: {
      type: "provisional",
      missing:
        "Fitts's slope b in seconds per bit for aimed reaching by novices and elites of one task",
    },
    axis: "speed",
  },
  undershoot: {
    key: "variation.undershoot",
    novice: 0.07,
    elite: 0.03,
    unit: "",
    source: {
      type: "provisional",
      missing:
        "the primary submovement's undershoot by skill (Elliott, Helsen and Chua 2001 report it as a share of the distance)",
    },
    axis: "path",
  },
  coupling: {
    key: "variation.coupling",
    novice: 0.9,
    elite: 0.3,
    unit: "",
    source: {
      type: "provisional",
      missing:
        "the cross-correlation of a chain's joint angles by skill (Vereijken et al. 1992 report its fall with practice)",
    },
    axis: "sequencing",
  },
  reaction: HUMAN_REACTION_BANDS,
};
