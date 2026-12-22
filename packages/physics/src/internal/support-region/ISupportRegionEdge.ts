import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISupportLimit } from "./ISupportLimit";

/** The mass centre `c` is inside one edge where `dot(normal, c) <= offset`. */
export interface ISupportRegionEdge {
  /**
   * Outward, at right angles to the total contact force, its level part of unit
   * length. At rest it is level.
   */
  readonly normal: IAutoMovieVector3;

  /** Metres. */
  readonly offset: number;

  /** The limit behind the edge, which holds at every other acceleration too. */
  readonly limit: ISupportLimit;
}
