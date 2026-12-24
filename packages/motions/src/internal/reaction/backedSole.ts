import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { sided } from "../social-act/sided";

/**
 * A place behind the sole as entered, or behind it as seen from a thing that is backed
 * away from. The foot faces that thing there.
 */
export function backedSole(
  side: AutoMovieHumanSide, metres: number, from?: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "site", site: sided("sole", side) },
    axes: "heading",
    ...(from === undefined ? {} : { toward: from }),
    z: { metres: -metres },
  };
}
