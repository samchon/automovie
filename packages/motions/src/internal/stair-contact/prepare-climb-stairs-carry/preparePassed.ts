import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * How far the weight has passed onto the prop at a ratio of the climb, from the
 * first tread touchdown to the last floor print's lift.
 */
export function preparePassed(
  first: number,
  last: number,
): (ratio: number) => number {
  if (last <= first) return (ratio: number): number => (ratio >= first ? 1 : 0);
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const span: number = last - first;
  return (ratio: number): number =>
    ease(Math.max(0, Math.min(1, (ratio - first) / span)));
}
