import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";
import type {
  IAutoMovieRecoveryEventRegion,
} from "../reconstruction/IAutoMovieRecoveryEventRegion";
import type {
  IAutoMovieRecoveryScalarIndex,
} from "../reconstruction/IAutoMovieRecoveryScalarIndex";
import type {
  IAutoMovieRecoveryScalarIntervalsSelection,
} from "../reconstruction/IAutoMovieRecoveryScalarIntervalsSelection";

/** Admit the immutable source and prepare the selected scalar interval index. */

export namespace IAutoMovieRecoveryAtlasObservationSource {
  /**
   * Result of the operation: Admit the immutable source and prepare the
   * selected scalar interval index.
   */
  export interface IResult {
    /**
     * Complete source-plane ordering used for deterministic scalar-interval
     * selection.
     */
    order: readonly number[];

    /**
     * Admitted scalar interval selection, including explicit excluded-window
     * accounting.
     */
    selection: IAutoMovieRecoveryScalarIntervalsSelection.IResult;

    /**
     * Finite scalar projections aligned with source vertices, in the same units
     * as query levels.
     */
    heights: number[];

    /**
     * Prepared source-cell query closure retaining the admitted source and
     * selected incidence convention.
     */
    region: (
      query: IAutoMovieRecoveryEventRegion.IQuery,
    ) => IAutoMovieRecoveryEventRegion.IResult;

    /**
     * Prepared immutable scalar face-interval index reused by all selected
     * plane or slab queries.
     */
    index: IAutoMovieRecoveryScalarIndex.ICreateResult;

    /** Settings that had no meaning, each with the value assumed for it. Absent when all had one. */
    findings?: readonly IAutoMovieRecoveryError.IAdmission[];
  }
}
