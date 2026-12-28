import type {
  IAutoMovieRecoveryEventRegion,
} from "../reconstruction/IAutoMovieRecoveryEventRegion";
import type {
  IAutoMovieRecoverySourceComponent,
} from "../reconstruction/IAutoMovieRecoverySourceComponent";
import type {
  IAutoMovieRecoverySourceCrease,
} from "../reconstruction/IAutoMovieRecoverySourceCrease";
import type {
  AutoMovieRecoveryRefusalCode,
} from "./AutoMovieRecoveryRefusalCode";
import type {
  IAutoMovieRecoveryAtlasObservationInput,
} from "./IAutoMovieRecoveryAtlasObservationInput";

/**
 * Observe original component crease edges with the existing oriented source
 * normals.
 */

export namespace IAutoMovieRecoveryAtlasObservationCreases {
  /**
   * Input `context` of the operation: Observe original component crease edges
   * with the existing oriented source normals.
   */
  export interface IContext {
    /**
     * Borrowed complete admitted observation request shared by this phase; the
     * phase does not change its source selection.
     */
    input: IAutoMovieRecoveryAtlasObservationInput;

    /**
     * Query-local source-cell and topology observation, borrowed unchanged for
     * this chart pass.
     */
    observed: IAutoMovieRecoveryEventRegion.IResult;

    /**
     * One observed source-cell component with independent topology
     * qualification.
     */
    component: IAutoMovieRecoverySourceComponent;

    /**
     * Observed original face-normal directions used only for acquisition
     * qualification, never generated-surface fallback.
     */
    sourceNormals: number[][];

    /**
     * Original node identity to declared incidence identity for the selected
     * source chart.
     */
    byRaw: Map<string, string>;

    /**
     * Records a source qualification failure in the caller-owned diagnostics;
     * it supplies no geometry. The code is for a program to branch on.
     */
    mark: (value: string, code: AutoMovieRecoveryRefusalCode) => void;

    /**
     * Actual termination or qualification reason; null, where allowed, means no
     * local failure was recorded.
     */
    reason: string | null;
  }

  /**
   * Result of the operation: Observe original component crease edges with the
   * existing oriented source normals.
   */
  export interface IResult {
    /**
     * Original face ordinals touched by admitted or unsupported crease
     * observations.
     */
    creaseFaces: number[];
    /**
     * Original source crease edges admitted by the declared angular policy,
     * retaining both incident face owners.
     */
    featureEdges: IAutoMovieRecoverySourceCrease[];
  }
}
