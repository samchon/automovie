import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { walkCuts } from "../locomotion/walkCuts";

/**
 * Read the cuts a walk declares: the actions it may be cut into, and in
 * which windows and how. A law that walks as its own act (an approach)
 * declares these as its `interrupts`. No refusal.
 */
export function stepCuts(): IAutoMovieMotionHumanActionLaw["interrupts"] {
  return walkCuts;
}
