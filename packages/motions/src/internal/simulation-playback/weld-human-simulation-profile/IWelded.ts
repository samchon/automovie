import type { IAutoMoviePhysicalSegment } from "@automovie/interface";

/**
 * A segment with what rides it.
 */
export interface IWelded {
  /** The segment, its riders welded in. */
  segment: IAutoMoviePhysicalSegment;

  /** By its collider, the welded bone's index, -1 for its own. */
  riders: readonly number[];
}
