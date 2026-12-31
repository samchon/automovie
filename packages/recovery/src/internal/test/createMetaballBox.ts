import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IMetaballSurface } from "../metaball-fitting/IMetaballSurface";
import { prepareMetaballSurface } from "../metaball-fitting/prepareMetaballSurface";

/** Prepare a closed box about the origin, two outward triangles a side. */
export function createMetaballBox([x, y, z]: AutoMovieVector3Tuple): IMetaballSurface {
  const corners: AutoMovieVector3Tuple[] = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ].map(([a, b, c]: number[]): AutoMovieVector3Tuple => [(a! * x) / 2, (b! * y) / 2, (c! * z) / 2]);
  const sides: AutoMovieVector3Tuple[] = [
    [0, 2, 1], [0, 3, 2], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5],
    [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7],
  ];
  return prepareMetaballSurface(corners, sides, false, 1, 1);
}
