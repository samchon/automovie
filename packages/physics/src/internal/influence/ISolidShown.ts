import type { IAutoMovieVector3 } from "@automovie/interface";

/** What a solid shows to a stream. */
export interface ISolidShown {
  /** Its frame in the axes of its link, eighteen numbers. */
  readonly frame: Float64Array;

  /** Its own axes in those of the link, three unit vectors. */
  readonly axes: readonly [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];

  /** Half extents along its own axes, metres. */
  readonly half: readonly [number, number, number];

  /** Square metres that it shows to a stream along each of its own axes. */
  readonly shown: readonly [number, number, number];

  /** Middle of its extents in its own axes, metres. */
  readonly middle: readonly [number, number, number];
}
