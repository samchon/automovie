import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { len } from "./len";
import { sub } from "./sub";

/*
 * Euclidean point distance in the points' common physical units.
 */
export function dist(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  return len(sub(a, b));
}
