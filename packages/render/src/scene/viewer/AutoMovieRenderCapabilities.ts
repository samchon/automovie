import type { IAutoMovieRenderCapabilities } from "@automovie/interface";
import type * as THREE from "three";

import { SHADOW_FILTERS } from "../../internal/environment-lighting/SHADOW_FILTERS";
import { COORDINATE_SETS } from "../../internal/material-textures/COORDINATE_SETS";

/** What this package's WebGL 2 backend can do. */
export namespace AutoMovieRenderCapabilities {
  /**
   * Shadow filters by light kind. A point light draws six cube faces, which the
   * backend filters while it samples them; it has no variance filter over a
   * cube.
   */
  export const shadowFilters: IAutoMovieRenderCapabilities["shadowFilters"] =
    SHADOW_FILTERS;

  /** State the capabilities of one live renderer, read from its own context. */
  export function of(
    renderer: Readonly<{
      capabilities: Pick<THREE.WebGLCapabilities, "maxTextureSize">;
    }>,
  ): IAutoMovieRenderCapabilities {
    return {
      shadowFilters: SHADOW_FILTERS,
      textureEdge: renderer.capabilities.maxTextureSize,
      coordinateSets: COORDINATE_SETS,
    };
  }
}
