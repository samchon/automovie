import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Oriented geometry in metres with cached plane and area data. */
export interface IMetaballFace {
  a: AutoMovieVector3Tuple;
  b: AutoMovieVector3Tuple;
  c: AutoMovieVector3Tuple;
  normal: AutoMovieVector3Tuple;
  centroid: AutoMovieVector3Tuple;
  area: number;
}
