import type { IAutoMovieVector3 } from "@automovie/interface";

/** Whether two vectors are equal component by component. */
export function sameVector(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}
