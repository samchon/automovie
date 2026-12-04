import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * The existing minimum-jerk ease between two phase ratios.
 * Parameter start: The ratio the ease begins at.
 * Parameter end: The ratio it ends at.
 * Returns: A reader of the ease at a ratio.
 */
export function prepareSurfaceBoardEase(
  start: number,
  end: number,
): (ratio: number) => number {
  const length: number = end - start;
  const { profile }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (ratio: number): number =>
    profile(Math.max(0, Math.min(1, (ratio - start) / length))).s;
}
