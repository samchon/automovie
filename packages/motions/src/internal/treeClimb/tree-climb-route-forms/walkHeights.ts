import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * The feet's heights walking up the bole, metres above its foot: a knee-high
 * and a hip-high step, at the body's own knee (the ankle's height and the
 * shank) and hip heights, so a small body's steps are its own.
 * Parameter measure: The body's measure.
 * Returns: The two heights, lower first.
 */
export function walkHeights(
  measure: IAutoMovieMotionHumanBody["measure"],
): readonly [number, number] {
  return [measure.ankleHeight + measure.shank, measure.hipHeight];
}
