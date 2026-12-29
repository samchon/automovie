import type { IAutoMovieRenderDrawingGroup } from "./IAutoMovieRenderDrawingGroup";

/**
 * Optional provenance supplied when preparing a render model template (#8822).
 */
export interface IAutoMovieRenderPreparedModelOptions {
  /**
   * Disjoint drawing-group provenance emitted for keyed extrusion paint zones
   * and named-face layers.
   *
   * Attaches band clipping to matching parts' materials and keeps disjoint
   * chunks of one logical occurrence exempt from intra-part overlap faults
   * without creating redundant meshes or duplicate solids.
   */
  readonly drawingGroups?: readonly IAutoMovieRenderDrawingGroup[];
}
