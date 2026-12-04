import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Measure Euclidean distance between two points in the same frame. */
export function measureRecoveryDistance(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  return AutoMovieEngineSolidVector.norm(AutoMovieEngineSolidVector.sub(a, b));
}
