/**
 * Deterministic work and invalidation counters reported by one
 * {@link IAutoMovieRenderModelInstance.applyLook} call (#8822).
 */
export interface IAutoMovieRenderLookDiagnostics {
  /** Number of parts in the updated model declaration inspected. */
  readonly partsInspected: number;

  /** Number of mounted meshes whose material binding actually changed. */
  readonly meshesUpdated: number;

  /** Number of new Three materials constructed during this look update. */
  readonly materialsBuilt: number;

  /** Number of parts whose material and band were unchanged and reused as-is. */
  readonly materialsReused: number;

  /** Number of retired instance-owned materials disposed after replacement. */
  readonly materialsDisposed: number;

  /** Number of updated or retained parts carrying an active band clip. */
  readonly bandClippedParts: number;

  /**
   * Number of vertex position buffer uploads performed by this look update.
   * Always `0` because look-only edits never rebuild or re-upload geometry.
   */
  readonly positionUploads: 0;
}
