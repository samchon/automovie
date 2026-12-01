import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A point of the array.
 */
export function humanInteractionMeshSideAt(x: Float64Array, i: number): IAutoMovieVector3 {
  return { x: x[3 * i]!, y: x[3 * i + 1]!, z: x[3 * i + 2]! };
}
