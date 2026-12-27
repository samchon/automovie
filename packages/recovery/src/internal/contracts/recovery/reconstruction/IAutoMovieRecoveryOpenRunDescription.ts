/** Callable read of saved fit and span information for one open run. */

export namespace IAutoMovieRecoveryOpenRunDescription {
  /**
   * Input `nodes` of the operation: Read the named saved open curves in
   * supplied run order.
   */
  export type INodes = readonly INodesItem[];

  /**
   * Result of the operation: Read the named saved open curves in supplied run
   * order.
   */
  export interface IResult {
    /** Saved curve names in the supplied node order. */
    curves: string[];

    /** Diagnostics for unavailable saved upper-estimate qualification. */
    diagnostics: string[];

    /** Count of saved fits explicitly marked as missing their tolerance target. */
    fitTargetMisses: number;

    /** Count of saved curves with a negative, unavailable upper estimate. */
    unqualifiedFitMetadata: number;

    /**
     * Largest saved nonnegative polyline upper estimate in millimetres, or null
     * if any estimate is unavailable.
     *
     * @minimum 0
     */
    fitPolylineUpperEstimateMaximumMm: number | null;

    /** Total saved cubic span count over the described open run. */
    sourceSpans: number | null;
  }

  /** One element of `INodes`. */
  export interface INodesItem {
    /** Saved station index in run order. */
    section: number;
    /** Original open fit index within the addressed saved report. */
    arc: number;
  }
}
