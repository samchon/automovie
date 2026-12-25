import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILooseFacet } from "./ILooseFacet";

/**
 * Write how the corners of each triangle make up its stretch along both threads, as
 * `ILooseSheet.slopes` states it. A triangle without an area has none.
 *
 * @param threads Unit direction of the first thread in each triangle.
 * @reference Baraff and Witkin, Large steps in cloth simulation, SIGGRAPH 1998, section 4.2: the
 *   stretch along both threads as a sum over the corners.
 */
export function slopeFacets(
  facets: readonly ILooseFacet[],
  threads: readonly AutoMovieVector3Tuple[],
): Float64Array {
  const slopes: Float64Array = new Float64Array(6 * facets.length);
  for (
    const [facet, { corners, normal: [nx, ny, nz], area }] of
    facets.entries()
  ) {
    if (area === 0) continue;
    const [ux, uy, uz]: AutoMovieVector3Tuple = threads[facet];
    const [vx, vy, vz]: AutoMovieVector3Tuple = [
      ny * uz - nz * uy,
      nz * ux - nx * uz,
      nx * uy - ny * ux,
    ];
    for (let corner: number = 0; corner < 3; ++corner) {
      // The share of a corner grows straight away from the side across from it.
      const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
        corners[(corner + 1) % 3],
        corners[(corner + 2) % 3],
      ];
      const [x, y, z]: AutoMovieVector3Tuple = [
        to[0] - from[0],
        to[1] - from[1],
        to[2] - from[2],
      ];
      const [gx, gy, gz]: AutoMovieVector3Tuple = [
        ny * z - nz * y,
        nz * x - nx * z,
        nx * y - ny * x,
      ];
      slopes[6 * facet +
        2 * corner] =
        (gx * ux +
        gy * uy +
        gz * uz) / (2 *
        area);
      slopes[6 * facet +
        2 * corner +
        1] =
        (gx * vx +
        gy * vy +
        gz * vz) / (2 *
        area);
    }
  }
  return slopes;
}
