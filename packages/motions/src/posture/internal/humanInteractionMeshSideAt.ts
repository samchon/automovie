import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A point of the array.
 */
export function prepareHumanInteractionMeshSideAt(
  i: number,
): (x: Float64Array) => IAutoMovieVector3 {
  const a: number = 3 * i;
  const b: number = 3 * i + 1;
  const c: number = 3 * i + 2;
  return (x: Float64Array): IAutoMovieVector3 => ({
    x: x[a]!,
    y: x[b]!,
    z: x[c]!,
  });
}
