import type { IAutoMovieLandmarkSet } from "@automovie/interface";

/**
 * A landmark set for bodies whose rig states none of its name, such as an
 * imported model, or in place of the one it states.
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
