import type { IAutoMovieVector3 } from "@automovie/interface";

/** Write a point of a frame in world axes. */
export function readPoint(
  frames: Float64Array,
  at: number,
  { x, y, z }: IAutoMovieVector3,
): [number, number, number] {
  return [
    frames[at] + frames[at + 3] * x + frames[at + 4] * y + frames[at + 5] * z,
    frames[at + 1] + frames[at + 6] * x + frames[at + 7] * y + frames[at + 8] * z,
    frames[at + 2] + frames[at + 9] * x + frames[at + 10] * y + frames[at + 11] * z,
  ];
}
