import type {
  IAutoMovieMotionHumanReading,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

const REACTION: IAutoMovieMotionHumanVariation.IRange["source"] = {
  type: "cited",
  citation: "Liu et al. 2018, combat athletes' reaction times",
};

const LEAD: IAutoMovieMotionHumanVariation.IRange["source"] = {
  type: "provisional",
  missing:
    "the lead a defender takes in live striking; Mori, Ohtani and Imanaka 2002, Hum Mov Sci 21:213, show the expert advantage in occlusion and video-response studies",
};

/** How fast a fighter reads a strike, from a novice to an elite. */
export const DEFENCE_READING: IAutoMovieMotionHumanReading = {
  mean: {
    key: "defend.reaction.mean",
    novice: 0.335,
    elite: 0.29,
    unit: "s",
    axis: "reaction",
    source: REACTION,
  },
  deviation: {
    key: "defend.reaction.deviation",
    novice: 0.06,
    elite: 0.04,
    unit: "s",
    axis: "reaction",
    source: REACTION,
  },
  tail: {
    key: "defend.reaction.tail",
    novice: 0.04,
    elite: 0.02,
    unit: "s",
    axis: "reaction",
    source: REACTION,
  },
  lead: {
    least: {
      key: "defend.lead.least",
      novice: 0,
      elite: 0.08,
      unit: "s",
      axis: "anticipation",
      source: LEAD,
    },
    most: {
      key: "defend.lead.most",
      novice: 0.03,
      elite: 0.15,
      unit: "s",
      axis: "anticipation",
      source: LEAD,
    },
  },
};
