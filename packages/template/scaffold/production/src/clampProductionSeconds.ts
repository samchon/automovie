/**
 * Clamp a seek time to the closed production interval. Duration is positive
 * seconds; a nonpositive duration throws before placement.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Math.max and Math.min clamp a seek time to the closed interval from zero to the duration; seconds and duration share one timebase, and a nonpositive duration throws before any placement. Neither bound is a tuned value: zero and the authored duration are the interval's ends, and no caller or time is special-cased.
 * @evidence contracts/development/implementation.md#efficient-algorithms One pure function holds the bounds; the Viewer seek and redraw completion in main.ts both import it. One comparison and two clamps cost constant time per call. Each call computes from its two numbers alone; there is no shared work to reuse. Nothing is allocated or retained.
 * @evidence contracts/development/common.md#meaningful-documentation The comment states the closed interval and the throw on a nonpositive duration.
 */
export function clampProductionSeconds(
  seconds: number,
  duration: number,
): number {
  if (duration <= 0) throw new Error("Production duration must be positive");
  return Math.max(0, Math.min(duration, seconds));
}
