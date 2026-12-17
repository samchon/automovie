import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { HANDOFF } from "./HANDOFF";

/**
 * Whether an overlay's hand on a side holds a prop on past the overlay's end:
 * the overlay drives that hand, and a hold of it began by the end and lasts
 * beyond it, so the prop stays in the hand after the overlay is gone.
 */
export function holdsOn(
  holds: readonly Pick<
    IAutoMovieMotionHumanSegment.IHeld,
    "side" | "start" | "end"
  >[],
  end: number,
  side: AutoMovieHumanSide,
): boolean {
  return holds.some(
    (
      held: Pick<IAutoMovieMotionHumanSegment.IHeld, "side" | "start" | "end">,
    ): boolean =>
      held.side === side &&
      held.start <= end + HANDOFF &&
      held.end > end + HANDOFF,
  );
}
