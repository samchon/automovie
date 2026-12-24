/**
 * Deterministic GPU buffer and texture byte accounting for mutable resources
 * detached from a shared prepared template by one live model instance
 * (#5149, #5154).
 */
export interface IAutoMovieRenderDetachedGpuBytes {
  /**
   * Mutable vertex attribute bytes (`position`, `normal` and, for a skin, `skinHome`
   * VBOs) allocated exclusively for this instance's detached geometries, with the
   * slopes of the weights of a skin at its own rest shape. Immutable attributes
   * shared by reference with the prepared template are excluded.
   */
  readonly geometryBytes: number;

  /**
   * Mutable CSR sparse morph entry texture bytes (`RGBA32F` position entries
   * plus optional `RGBA16F` normal entries) owned exclusively by this instance.
   * Offset textures shared with the prepared template are excluded; those of a
   * layout that grew are this instance's own and are included.
   */
  readonly morphEntryBytes: number;

  /** Total detached GPU bytes owned exclusively by this instance (`geometryBytes + morphEntryBytes`). */
  readonly totalBytes: number;

  /** Number of piece geometries currently detached from the shared template. */
  readonly detachedGeometryCount: number;

  /** Number of CSR sparse morph layouts currently detached from the shared template. */
  readonly detachedMorphLayoutCount: number;
}
