import type { IAutoMovieVector3 } from "@automovie/interface";

/** One solid of a link as a fluid meets it, in the axes of the link. */
export interface IFlowSolid {
  /** Number of the link. */
  readonly link: number;

  /** Middle of its volume, or of its extents when it bounds none, metres. */
  readonly centre: IAutoMovieVector3;

  /** Its own axes, three unit vectors. */
  readonly axes: readonly [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];

  /** Half extents along its own axes, metres. */
  readonly half: readonly [number, number, number];

  /** Square metres that it shows to a stream along each of its own axes. */
  readonly shown: readonly [number, number, number];

  /** Cubic metres, 0 for a surface that bounds none. */
  readonly volume: number;
}
