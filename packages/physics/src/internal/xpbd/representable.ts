import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

export function representable(v: Vector): boolean {
  return Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) <= Number.MAX_VALUE;
}
