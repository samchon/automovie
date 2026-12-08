import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { WALK_YIELDS } from "../locomotion/WALK_YIELDS";

/**
 * Read the channels a walk lets an overlay take: the head, the hands and the
 * arms it would swing. A law that walks as its own act declares these as
 * its `yields`. No refusal.
 */
export function stepYields(): IAutoMovieMotionHumanActionLaw["yields"] {
  return WALK_YIELDS;
}
