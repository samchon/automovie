import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** Read particle `id`'s coordinates from a packed xyz buffer. */
export function readIndexedClothPoint(
  values: Float64Array<ArrayBufferLike>,
  id: number,
): Vector {
  return { x: values[3 * id]!, y: values[3 * id + 1]!, z: values[3 * id + 2]! };
}
