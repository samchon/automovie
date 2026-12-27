import type {
  IAutoMovieRecoveryOpenCurveTip,
} from "../curve/IAutoMovieRecoveryOpenCurveTip";
import type {
  IAutoMovieRecoveryOpenContinuationEdge,
} from "../geometry/IAutoMovieRecoveryOpenContinuationEdge";
import type {
  IAutoMovieRecoveryOpenArcAddress,
} from "./IAutoMovieRecoveryOpenArcAddress";

/**
 * Prepare immutable saved open-arc continuation maps before local surface
 * emission.
 */

export namespace IAutoMovieRecoveryLocalContinuationPreparation {
  /**
   * Result of the operation: Prepare immutable saved open-arc continuation maps
   * before local surface emission.
   */
  export interface IResult {
    /**
     * Stable incidence identity used for deterministic registry lookup;
     * matching text does not imply coordinate equality.
     */
    key: (n: IAutoMovieRecoveryOpenArcAddress) => string;

    /**
     * Saved open-arc identity to its unique outgoing continuation edge;
     * branching remains unsupported.
     */
    outgoing: Map<string, IAutoMovieRecoveryOpenContinuationEdge>;

    /**
     * Saved open-arc identity to its unique incoming continuation edge;
     * branching remains unsupported.
     */
    incoming: Map<string, IAutoMovieRecoveryOpenContinuationEdge>;

    /** Point below a saved open arc where its surface starts, by arc identity. */
    starts: Map<string, IAutoMovieRecoveryOpenCurveTip>;

    /** Point above a saved open arc where its surface ends, by arc identity. */
    ends: Map<string, IAutoMovieRecoveryOpenCurveTip>;

    /**
     * Admitted saved-section pair records or their counted population,
     * preserving the caller's pair order.
     */
    pairs: number;

    /**
     * Observed continuation components that cannot authorize a supported
     * surface bridge.
     */
    unsupportedGroups: number;

    /** Unsupported continuation groups containing at least one saved open arc. */
    unsupportedGroupsWithOpenArcs: number;
  }
}
