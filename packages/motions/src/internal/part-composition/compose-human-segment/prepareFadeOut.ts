import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * Remaining release share for the given fade duration.
 */
export function prepareFadeOut(): (
  remaining: number,
  duration: number,
) => number {
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (remaining: number, duration: number): number =>
    share(Math.min(1, Math.max(0, remaining / duration)));
}
