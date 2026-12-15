import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";

/**
 * The seconds of one crawl or tread cycle for this swimmer and take, before
 * the manner's tempo.
 *
 * Stroke rate does not separate skill levels at a matched relative pace
 * (Matsuda et al. 2014, J Hum Kinet 44:67, no stroke-rate difference between
 * elite and beginner swimmers at any of four velocities; Seifert et al. 2007,
 * Med Sci Sports Exerc 39:1784; Kapus et al. 2008, J Sports Sci Med 7:106,
 * 0.70 and 0.71 Hz), so a crawl cycle keeps the stroke's 1.4 s
 * and a treading cycle its 1 s at every skill. Skill shows in the distance a
 * cycle covers (`readSurfaceSwimStrokeLength`) and in how regular the cadence
 * is: a novice's take strays 6 % and an elite's 2 %, half of it the
 * swimmer's own style. The same occurrence reads the same period in its
 * measure, its path and its plan.
 *
 * @param context The occurrence's context.
 * @param prone A crawl when true, a tread when false.
 * @returns The seconds and their report entry.
 */
export function readSurfaceSwimPeriod(
  context: IAutoMovieMotionHumanActionContext,
  prone: boolean,
): IAutoMovieMotionHumanVariation.IQuantified {
  return AutoMovieMotionHumanVariation.quantity(context, {
    range: prone ? CRAWL : TREAD,
  });
}

const CRAWL: IAutoMovieMotionHumanVariation.IRange = {
  key: "swim.crawl.period",
  novice: 1.4,
  elite: 1.4,
  unit: "s",
  axis: "timing",
  scatter: [0.06, 0.02],
  source: {
    type: "cited",
    citation:
      "Kapus et al. 2008, J Sports Sci Med 7:106, Table 1: 0.70 Hz recreational and 0.71 Hz competitive stroke rate over a maximal 200 m front crawl, no difference between groups; Matsuda et al. 2014, J Hum Kinet 44:67",
  },
};

const TREAD: IAutoMovieMotionHumanVariation.IRange = {
  key: "swim.tread.period",
  novice: 1,
  elite: 1,
  unit: "s",
  axis: "timing",
  scatter: [0.06, 0.02],
  source: {
    type: "provisional",
    missing:
      "treading-water sculling cycle seconds and their take-to-take spread by level",
  },
};
