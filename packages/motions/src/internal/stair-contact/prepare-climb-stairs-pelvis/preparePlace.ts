import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The pelvis's place over a step.
 */
export function preparePlace(
  start: number,
  end: number,
  position: (ratio: number) => IAutoMovieVector3,
  ease: (u: number) => number,
): (t: number) => IAutoMovieVector3 {
  const span: number = end - start;
  return (t: number): IAutoMovieVector3 =>
    position(ease(Math.min(1, Math.max(0, (t - start) / span))));
}
