import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read one vector from a prepared curve's sample.
 */
export function prepareAt(
  i: number,
): (sample: readonly number[]) => IAutoMovieVector3 {
  const j: number = i + 1;
  const k: number = i + 2;
  return (sample: readonly number[]): IAutoMovieVector3 => ({
    x: sample[i]!,
    y: sample[j]!,
    z: sample[k]!,
  });
}
