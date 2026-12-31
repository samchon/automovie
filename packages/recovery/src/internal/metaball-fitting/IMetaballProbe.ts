import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One area stratum with locally bounded sign constraints. */
export interface IMetaballProbe {
  centroid: AutoMovieVector3Tuple;
  normal: AutoMovieVector3Tuple;
  inside: AutoMovieVector3Tuple;
  outside: AutoMovieVector3Tuple;
  thickness: number;
  weight: number;
}
