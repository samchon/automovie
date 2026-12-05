import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionClock } from "@automovie/interface";

/**
 * Whether the hand lies on its region at a time.
 * Parameter clock: The touch's clock.
 * Returns: For a time since the action's start, true from `ready` up to,
 * not including, `relax`.
 */
export function prepareHumanTouchHolding(
  clock: IAutoMovieMotionClock,
): (t: number) => boolean {
  const holding = AutoMovieEngineKeyframeSearch.prepareFirstContaining([
    { start: clock.time("ready"), end: clock.time("relax") },
  ]);
  return (t: number): boolean => holding(t) !== undefined;
}
