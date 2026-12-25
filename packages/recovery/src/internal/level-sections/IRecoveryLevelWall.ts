import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A surface through open curves, with the borders it has at saved sections. */
export interface IRecoveryLevelWall {
  /** Points in metres. */
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;

  /** Its first and last border, as far as they lie on a saved open curve. */
  ends: {
    section: number;

    /** The curve, by its place in the section's report. */
    arc: number;

    /** Negative when the surface runs against the saved curve. */
    winding: 1 | -1;

    /** The border's points, in the direction of the surface. */
    points: Readonly<AutoMovieVector3Tuple>[];
  }[];
}
