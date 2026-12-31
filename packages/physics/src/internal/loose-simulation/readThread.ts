import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILooseFacet } from "./ILooseFacet";
import { drawFacet } from "./drawFacet";

/** Read the unit direction of the first thread of a triangle where it lies. It is 0 without an area. */
export function readThread(
  { corners, area }: ILooseFacet,
  slopes: Float64Array,
  cell: number,
): AutoMovieVector3Tuple {
  if (area === 0) return [0, 0, 0];
  const [x, y, z] = drawFacet(
    Float64Array.from(corners.flat()),
    slopes,
    cell,
    [0, 1, 2],
  );
  const size: number = Math.sqrt(x * x + y * y + z * z);
  return size > 0 ? [x / size, y / size, z / size] : [0, 0, 0];
}
