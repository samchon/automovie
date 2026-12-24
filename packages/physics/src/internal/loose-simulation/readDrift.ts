import type { ILooseSweep } from "./ILooseSweep";

/** Read by how much one of some conditions has grown since the begin of a small step, along the ways in which it grows now. */
export function readDrift(
  { places, before }: ILooseSweep,
  points: ArrayLike<number>,
  moves: Float64Array,
  row: number,
): number {
  let sum: number = 0;
  for (let k: number = 0; k < points.length; ++k)
    for (let axis: number = 0; axis < 3; ++axis)
      sum += moves[3 * (points.length * row +
      k) +
      axis] * (places[3 * points[k] +
      axis] -
      before[3 * points[k] +
      axis]);
  return sum;
}
