import type { ILooseStrained } from "./ILooseStrained";
import { createStrained } from "./createStrained";
import { drawFacet } from "./drawFacet";

/**
 * Read the three strains of a triangle: how much longer each thread is, and the product of both directions.
 *
 * @param wear What of them stays, by triangle.
 * @param out The lists to write them into.
 * @param read A single strain and its derivative, all three with their derivatives,
 *   or just the three strains. Other entries in the lists stay untouched.
 * @reference Baraff and Witkin, Large steps in cloth simulation, SIGGRAPH 1998, sections 4.2 and 4.3.
 */
export function strainFacet(
  places: Float64Array,
  slopes: Float64Array,
  wear: Float64Array,
  cell: number,
  corners: ArrayLike<number>,
  out: ILooseStrained = createStrained(),
  read: "all" | "values" | number = "all",
): ILooseStrained {
  const { ways, values, moves } = out;
  drawFacet(places, slopes, cell, corners, ways);
  for (let thread: number = 0; thread < 2; ++thread) {
    if (typeof read === "number" && read !== thread) continue;
    const at: number = 3 * thread;
    const size: number = Math.sqrt(
      ways[at] * ways[at] + ways[at + 1] * ways[at + 1] + ways[at + 2] * ways[at + 2],
    );
    values[thread] = size - 1 - wear[3 * cell + thread];
    if (read === "values") continue;
    // Drawn together to a point it has no direction, and nothing tells where it would open.
    for (let corner: number = 0; corner < 3; ++corner)
      for (let axis: number = 0; axis < 3; ++axis)
        moves[9 * thread + 3 * corner + axis] = size > 0
          ? (slopes[6 * cell + 2 * corner + thread] * ways[at + axis]) / size
          : 0;
  }
  if (typeof read === "number" && read !== 2) return out;
  values[2] =
    ways[0] * ways[3] + ways[1] * ways[4] + ways[2] * ways[5] - wear[3 * cell +
      2];
  if (read === "values") return out;
  for (let corner: number = 0; corner < 3; ++corner)
    for (let axis: number = 0; axis < 3; ++axis)
      moves[18 + 3 * corner + axis] =
        slopes[6 * cell +
          2 * corner] * ways[3 +
          axis] + slopes[6 * cell +
          2 * corner +
          1] * ways[axis];
  return out;
}
