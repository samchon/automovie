import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { sided } from "../social-act/sided";

/** A place beside the sole as entered, outward on its own side and ahead. */
export function besideSole(
  side: AutoMovieHumanSide,
  out: number,
  ahead: number = 0,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "site", site: sided("sole", side) },
    axes: "heading",
    x: { shares: { shoulderHalfWidth: side === "left" ? out : -out } },
    z: { shares: { shoulderHalfWidth: ahead } },
  };
}
