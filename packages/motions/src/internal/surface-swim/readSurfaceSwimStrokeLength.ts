import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";

/**
 * The distance one crawl cycle covers for this swimmer, metres.
 *
 * Stroke length is what separates skilled from unskilled front crawl:
 * elite swimmers cover more distance a cycle than beginners at the same
 * relative pace, with the same stroke rate (Matsuda et al. 2014, J Hum
 * Kinet 44:67; Seifert et al. 2007, Med Sci Sports Exerc 39:1784; Craig and
 * Pendergast 1979). It is read on the swimmer's path skill between a
 * recreational swimmer's 2.0 m and a competitive swimmer's 2.2 m (Kapus et
 * al. 2008, J Sports Sci Med 7:106, Table 1); a slower manner lowers the
 * stroke rate, not the distance a cycle covers. It takes no trial
 * scatter, so a path's whole-cycle admission never depends on the seed.
 *
 * @param context The occurrence's context.
 * @returns The metres and their report entry.
 */
export function readSurfaceSwimStrokeLength(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanVariation.IQuantified {
  return AutoMovieMotionHumanVariation.quantity(context, { range: LENGTH });
}

const LENGTH: IAutoMovieMotionHumanVariation.IRange = {
  key: "swim.crawl.strokeLength",
  novice: 2,
  elite: 2.2,
  unit: "m",
  axis: "path",
  source: {
    type: "cited",
    citation:
      "Kapus et al. 2008, J Sports Sci Med 7:106, Table 1: velocity over stroke rate over a maximal 200 m front crawl, recreational 1.42 m/s at 0.70 Hz (2.03 m) and competitive 1.57 m/s at 0.71 Hz (2.21 m)",
  },
};
