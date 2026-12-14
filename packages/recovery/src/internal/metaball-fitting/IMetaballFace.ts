import type { AutoMovieVector3Tuple as Point } from "@automovie/interface";

/** Oriented geometry in metres with cached plane and area data. */
export interface IMetaballFace {
  a: Point;
  b: Point;
  c: Point;
  normal: Point;
  centroid: Point;
  area: number;
}
