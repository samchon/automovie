import type { IAutoMovieLandmarkSet } from "@automovie/interface";

/**
 * A landmark set and the bodies of a subject that have it.
 *
 * @todo Waits for a compiled rig to carry its landmark sets. Then the pose pass
 *   reads them from the drawn rigs, and a subject names no bodies here.
 */
export interface IAutoMovieRenderLandmarkSupply {
  /** The set, drawn once for each body. */
  readonly set: IAutoMovieLandmarkSet;

  /**
   * Inspection path patterns of the bodies, such as `horse` or `stage/horse.*`.
   * The topmost object that a pattern matches is one body with everything
   * beneath it.
   */
  readonly figures: readonly string[];
}
