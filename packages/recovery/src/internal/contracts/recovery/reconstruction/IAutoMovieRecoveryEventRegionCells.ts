import type {
  AutoMovieRecoverySourceTopologyIssueCode,
} from "../geometry/AutoMovieRecoverySourceTopologyIssueCode";
import type {
  IAutoMovieRecoveryEventRegion,
} from "./IAutoMovieRecoveryEventRegion";
import type {
  IAutoMovieRecoverySourceCellNode,
} from "./IAutoMovieRecoverySourceCellNode";

/** Callable creation of clipped source cells and local observation indices. */

export namespace IAutoMovieRecoveryEventRegionCells {
  /**
   * Result of the operation: Clip the supplied complete candidate overlap
   * population against both closed scalar planes.
   */
  export interface IResult {
    /**
     * Mutable per-query result populated by subsequent topology and port
     * stages.
     */
    result: IAutoMovieRecoveryEventRegion.IResult;

    /** Admitted lower scalar level in millimetres. */
    lower: number;

    /** Admitted upper scalar level in millimetres. */
    upper: number;

    /** Lookup from raw clipped node ID to its original node record. */
    nodeMap: Map<string, IAutoMovieRecoverySourceCellNode>;

    /** Ordered raw clipped polygon nodes by result cell ID. */
    cellNodes: Map<number, IAutoMovieRecoverySourceCellNode[]>;

    /** Original source face ordinal to its retained clipped-cell ID. */
    faceCells: Map<number, number>;

    /**
     * Attach a classified issue to the current cell result and return its issue
     * index.
     */
    issue: (
      code: AutoMovieRecoverySourceTopologyIssueCode,
      cells: number[],
      occurrences?: string[],
      ports?: string[],
    ) => number;
  }
}
