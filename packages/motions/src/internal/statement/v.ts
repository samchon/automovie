import type { IAutoMovieVector3 } from "@automovie/interface";

/** A place or a direction by its three numbers. */
export function v(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
