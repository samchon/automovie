import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** The points of a camera, their pixels and what is known of its orientation. */
export interface IRecoveryPhotoPoseProblem {
  readonly points: readonly Readonly<AutoMovieVector3Tuple>[];
  readonly pixels: readonly Readonly<AutoMovieVector2Tuple>[];

  /** Reciprocal of the standard deviation of each pixel coordinate. */
  readonly weights: readonly number[];
  readonly intrinsic: readonly number[];

  /**
   * A known orientation, exact or with the reciprocal of its standard deviation
   * in radians about any axis. Null where nothing is known.
   */
  readonly orientation: { readonly rotation: readonly number[]; readonly weight: number | null } | null;

  /** The least singular ratio that decides whether other points hold the camera. */
  readonly minimumRatio: number;
  readonly maxSingularSweeps: number;
  readonly maxIterations: number;
}
