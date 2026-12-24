import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A triangle of a sheet as it lies when nothing strains it. */
export interface ILooseFacet {
  /** Numbers of its corners in the part. */
  readonly points: readonly [number, number, number];

  /** Where they lie: in the plane of its flat piece with a third number of 0, else on the rest shape. Metres. */
  readonly corners: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];

  /** Unit direction across it, by the order of its corners. All 0 for one without an area. */
  readonly normal: AutoMovieVector3Tuple;

  /** Square metres. */
  readonly area: number;
}
