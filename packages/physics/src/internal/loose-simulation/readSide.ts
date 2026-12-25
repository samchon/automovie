import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILooseFacet } from "./ILooseFacet";

/** Read the side that begins at a corner of a triangle with an area. */
export function readSide(
  { corners, normal: [nx, ny, nz], area }: ILooseFacet,
  corner: number,
): ISide {
  const [from, to, across]: readonly AutoMovieVector3Tuple[] = [
    corners[corner],
    corners[(corner + 1) % 3],
    corners[(corner + 2) % 3],
  ];
  const [x, y, z]: AutoMovieVector3Tuple = [
    to[0] - from[0],
    to[1] - from[1],
    to[2] - from[2],
  ];
  const length: number = Math.sqrt(x * x + y * y + z * z);
  const way: AutoMovieVector3Tuple = [x / length, y / length, z / length];
  return {
    length,
    way,
    height: (2 * area) / length,
    inward: [
      ny * way[2] - nz * way[1],
      nz * way[0] - nx * way[2],
      nx * way[1] - ny * way[0],
    ],
    along: (across[0] - from[0]) * way[0] + (across[1] - from[1]) * way[1] + (across[2] - from[2]) * way[2],
  };
}

/** A side of a triangle, by its direction and the corner across from it. */
interface ISide {
  /** Metres. */
  readonly length: number;

  /** Unit direction from its first corner. */
  readonly way: AutoMovieVector3Tuple;

  /** Unit direction from it into the triangle. */
  readonly inward: AutoMovieVector3Tuple;

  /** Metres along it from its first corner to the one across. */
  readonly along: number;

  /** Metres from it to the corner across. */
  readonly height: number;
}
