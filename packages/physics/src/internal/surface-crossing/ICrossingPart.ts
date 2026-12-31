import type { AutoMovieGeometrySurfaceTreeOperations } from "@automovie/geometry";

import type { ICrossingForm } from "./ICrossingForm";

/** One surface at its present place, ready to be compared. */
export interface ICrossingPart extends ICrossingForm {
  /** Whether it bounds a body. */
  readonly closed: boolean;

  /** Metres by which a vertex may be wrong. */
  readonly error: number;

  /**
   * Metres by which rounding may misplace a posed vertex, or a place between two of them, at the
   * present place.
   */
  rounding: number;

  /** The label of each vertex, or `null` when it has none. */
  readonly labels: ArrayLike<number> | null;

  /** Places of the vertices in the world, metres. */
  readonly positions: Float64Array;

  /** The search for the nearest place in `tree`, which stands in the world. */
  readonly nearest: ReturnType<
    typeof AutoMovieGeometrySurfaceTreeOperations.prepareNearestSurfaceSearch
  >;

  /** The region of each vertex of a piece that is cut, valid for the pair at hand alone. */
  readonly regionOf: Int32Array;
}
