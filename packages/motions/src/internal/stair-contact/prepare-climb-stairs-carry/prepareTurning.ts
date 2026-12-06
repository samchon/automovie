import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * How far the trunk turns with the prop at a ratio of the climb, from the last
 * floor print's lift to the end.
 */
export function prepareTurning(last: number): (ratio: number) => number {
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const span: number = Math.max(1e-9, 1 - last);
  return (ratio: number): number =>
    ease(Math.max(0, Math.min(1, (ratio - last) / span)));
}
