import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/**
 * The forced knots of a correction over a window: its ramps' ends and its
 * support phase's bounds, where its weight changes, and each event, where its
 * support changes, strictly inside the window, ascending and distinct.
 * Parameter window: The correction's window.
 * Parameter events: Seconds the correction's support or weight changes at.
 * Returns: The forced knot seconds.
 */
export function prepareHumanPostureCorrectionMarks(
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  events: readonly number[],
): number[] {
  const { start, end } = window;
  return [
    start + window.ramp.in,
    end - window.ramp.out,
    ...(window.phase === undefined ? [] : [window.phase.start, window.phase.end]),
    ...events,
  ]
    .filter((t: number): boolean => t > start && t < end)
    .sort((a: number, b: number): number => a - b)
    .filter(
      (t: number, i: number, all: number[]): boolean =>
        i === 0 || t > all[i - 1]!,
    );
}
