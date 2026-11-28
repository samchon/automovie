import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/*
 * Unit direction; a zero input remains zero so callers can handle degeneracy
 * explicitly.
 */
export function norm(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return AutoMovieEngineVector3.normalizeTuple(a);
}
