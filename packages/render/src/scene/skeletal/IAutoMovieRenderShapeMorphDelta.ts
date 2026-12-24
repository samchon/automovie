/**
 * Transported rest-space position and optional normal deltas for one morph
 * target on a reshaped model part (#5154).
 *
 * Used by {@link IAutoMovieRenderShapeUpdate.morphDeltas} to keep facial,
 * eyelid, lip, jaw and corrective morph targets calibrated in tangent space as
 * live parametric sliders reshape the underlying rest mesh. Updates overwrite
 * the entries of the vertices that the target already moves, without a new
 * texture. When a target begins to move another vertex, the instance builds the
 * textures of that piece again once, and keeps the vertex from then on, at zero
 * when it is at rest.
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
