import type { IAutoMovieVector3 } from "@automovie/interface";

/** Turn a vector out of a frame into world axes, times a size. */
export function turnVector(
  frame: Float64Array,
  { x, y, z }: IAutoMovieVector3,
  size: number,
): [number, number, number] {
  return [
    size * (frame[3] * x + frame[4] * y + frame[5] * z),
    size * (frame[6] * x + frame[7] * y + frame[8] * z),
    size * (frame[9] * x + frame[10] * y + frame[11] * z),
  ];
}
