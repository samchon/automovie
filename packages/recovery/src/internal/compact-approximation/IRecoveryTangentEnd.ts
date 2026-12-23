import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** What a fitted piece takes over from its source at one end. */
export interface IRecoveryTangentEnd {
  /** The position in millimetres. */
  point: Readonly<AutoMovieVector2Tuple>;

  /** The unit direction of increasing parameter. */
  tangent: Readonly<AutoMovieVector2Tuple>;
}
