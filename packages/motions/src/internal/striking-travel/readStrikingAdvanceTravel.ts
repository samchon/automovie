import type {
  IAutoMovieMotionHumanStrikingAdvance,
} from "@automovie/interface";

import type {
  ITravelContext,
} from "./read-striking-advance-travel/ITravelContext";
import { LUNGE } from "./read-striking-advance-travel/LUNGE";
import { STEP } from "./read-striking-advance-travel/STEP";

/** Read the staged foot travel from the actor's stature and chosen movement. */
export function readStrikingAdvanceTravel(
  context: ITravelContext,
  advance: IAutoMovieMotionHumanStrikingAdvance.Advance,
): number {
  return advance === "none"
    ? 0
    : (advance === "lunge" ? LUNGE : STEP) * context.body.measure.stature;
}
