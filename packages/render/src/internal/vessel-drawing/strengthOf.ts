import type { IAutoMovieVector3 } from "@automovie/interface";

/** How strong a free fall is, metres per second squared. */
export function strengthOf({ x, y, z }: IAutoMovieVector3): number {
  return Math.sqrt(x * x + y * y + z * z);
}
