import type { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type { IAutoMovieImplicitRegion } from "@automovie/interface";

/**
 * Transported implicit contact regions and shared-grid region index for one
 * reshaped instance (#5154).
 */
export interface ITransportedRegionIndexResult {
  /** Region descriptors with bone-local scaled and transported bounds and radii. */
  readonly regions: readonly IAutoMovieImplicitRegion[];

  /** Region index wrapping the template's pre-sampled HRBF grids without re-bake. */
  readonly index: AutoMovieGeometryImplicitSkinning.IRegionIndex;
}
