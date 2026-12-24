import { drawFacet } from "./drawFacet";

/**
 * Read the three strains of a triangle: how much longer each thread is, and the product of both directions.
 *
 * @param wear What of them stays, by triangle.
 * @reference Baraff and Witkin, Large steps in cloth simulation, SIGGRAPH 1998, sections 4.2 and 4.3.
 */
export function strainFacet(
  places: Float64Array,
  slopes: Float64Array,
  wear: Float64Array,
  cell: number,
  corners: ArrayLike<number>,
): IStrained {
  const ways: Float64Array = drawFacet(places, slopes, cell, corners);
  const values: Float64Array = new Float64Array(3);
  const moves: Float64Array = new Float64Array(27);
  for (let thread: number = 0; thread < 2; ++thread) {
    const [x, y, z] = ways.subarray(3 * thread, 3 * thread + 3);
    const size: number = Math.sqrt(x * x + y * y + z * z);
    values[thread] = size - 1 - wear[3 * cell + thread];
    // Drawn together to a point it has no direction, and nothing tells where it would open.
    if (size > 0)
      for (let corner: number = 0; corner < 3; ++corner)
      for (
      let axis: number = 0;
      axis < 3;
      ++axis
    )
      moves[9 * thread +
      3 * corner +
      axis] = (slopes[6 * cell +
      2 * corner +
      thread] *
      ways[3 * thread +
      axis]) / size;
  }
  values[2] =
    ways[0] * ways[3] + ways[1] * ways[4] + ways[2] * ways[5] - wear[3 * cell +
    2];
  for (let corner: number = 0; corner < 3; ++corner)
    for (let axis: number = 0; axis < 3; ++axis)
      moves[18 +
      3 * corner +
      axis] = slopes[6 * cell +
      2 * corner] * ways[3 +
      axis] + slopes[6 * cell +
      2 * corner +
      1] * ways[axis];
  return { values, moves };
}

/** How a triangle is strained, and how its corners change that. */
interface IStrained {
  /** Strain along the first thread, across it, and shear, without the part that stays. */
  readonly values: Float64Array;

  /** By how much each of the three grows with each metre of each corner, nine numbers each. */
  readonly moves: Float64Array;
}
