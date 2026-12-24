import type { IAutoMovieModel } from "@automovie/interface";

import type { AutoMovieRenderTextureCache } from "./AutoMovieRenderTextureCache";

/**
 * Model definitions, requested identities and the shot's texture owner used to
 * lower borrowed surface materials. Resolution admits the complete requested
 * identity set before constructing any runtime materials.
 */
export interface IAutoMovieRenderBuildMaterialLibraryProps {
  /**
   * Caller-owned compiled models searched for each requested material. Equal
   * declarations may repeat. Of conflicting ones the model that sorts first is
   * drawn, with a fault on the material.
   */
  models: readonly IAutoMovieModel[];

  /**
   * Material ids requested by borrowing surfaces; null uses their
   * renderer-owned default. An id that no model declares gives the default surface
   * with a fault, and repeated ids are constructed only once.
   */
  materialIds: Iterable<string | null>;

  /**
   * Shot-owned cache primed before construction. Absent, the materials are drawn
   * without their textures, each named by a fault. The library
   * borrows its resolver and never disposes this cache.
   */
  textures?: AutoMovieRenderTextureCache;
}
