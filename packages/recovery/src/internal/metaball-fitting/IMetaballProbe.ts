import type { AutoMovieVector3Tuple as Point } from "@automovie/interface";

/** One area stratum with locally bounded sign constraints. */
export interface IMetaballProbe {
  centroid: Point;
  normal: Point;
  inside: Point;
  outside: Point;
  thickness: number;
  alignment: number;
  weight: number;
}
