import type {
  IAutoMovieRecoverySourceHalfedge,
} from "../reconstruction/IAutoMovieRecoverySourceHalfedge";

/**
 * Callable connected-source topology and directed boundary annotation for a
 * clipped query.
 */

export namespace IAutoMovieRecoveryEventRegionTopology {
  /**
   * Result of the operation: Join dimension-two clipped cells through
   * source-relative edge incidence.
   */
  export interface IResult {
    /** Declared edge incidence keys and their directed source occurrences. */
    edges: Map<string, IAutoMovieRecoverySourceHalfedge[]>;

    /** Directed occurrence population indexed by owning clipped cell ID. */
    cellOccurrences: Map<number, IAutoMovieRecoverySourceHalfedge[]>;

    /** Dimension-two components touching each selected node identity. */
    vertexComponents: Map<string, Set<number>>;

    /** Clipped reference cells touching each selected node identity. */
    vertexCells: Map<string, Set<number>>;

    /** Translate a raw clipping node ID to its prepared incidence key. */
    incidence: (raw: string) => string;
  }
}
