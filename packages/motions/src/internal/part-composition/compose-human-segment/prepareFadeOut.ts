import { AutoMovieCoreMotionSampling } from "@automovie/core";

/**
 * Remaining release share for the given fade duration.
 */
export function prepareFadeOut(): (
  remaining: number,
  duration: number,
) => number {
  const { share }: ReturnType<
    typeof AutoMovieCoreMotionSampling.prepareMinimumJerk
  > = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (remaining: number, duration: number): number =>
    share(Math.min(1, Math.max(0, remaining / duration)));
}
