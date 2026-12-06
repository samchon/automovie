import type { IAutoMovieMotionEvent } from "@automovie/interface";

/**
 * Emit simultaneous support events in chronological order.
 */
export function byShare(
  left: IAutoMovieMotionEvent,
  right: IAutoMovieMotionEvent,
): number {
  return left.time - right.time;
}
