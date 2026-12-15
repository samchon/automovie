/**
 * Transported rest-space position and optional normal deltas for one morph
 * target on a reshaped model part (#5154).
 *
 * Used by {@link IAutoMovieRenderShapeUpdate.morphDeltas} to keep facial,
 * eyelid, lip, jaw and corrective morph targets calibrated in tangent space as
 * live parametric sliders reshape the underlying rest mesh. Updates overwrite
 * entries within the template target's fixed nonzero CSR support so immutable
 * offset textures are shared without reallocation; any nonzero position or
 * normal delta for a vertex outside that template support is rejected before
 * mutation rather than silently dropped.
 */
export interface IAutoMovieRenderShapeMorphDelta {
  /** Morph target name matching the authored source mesh's target list. */
  readonly name: string;

  /**
   * Ascending source vertex indices moved by this target, or null/undefined
   * when `positions` (and optional `normals`) cover every source vertex
   * densely in source vertex order.
   */
  readonly indices?: ArrayLike<number> | null;

  /**
   * Transported position deltas `[dx, dy, dz, ...]` in metres, aligned with
   * `indices` when sparse or with `[0 .. sourceVertexCount)` when dense.
   */
  readonly positions: ArrayLike<number>;

  /**
   * Optional transported normal deltas `[dnx, dny, dnz, ...]`, aligned with
   * `positions`, or null/undefined to leave normal deltas unchanged.
   */
  readonly normals?: ArrayLike<number> | null;
}
