import type { IAutoMovieCompiledInstanceSet } from "@automovie/interface";

import type { IInstancePrototypeChunkObject } from "./IInstancePrototypeChunkObject";

/**
 * One compiled chunk and its persistent prototype visibility state.
 */
export interface IInstanceChunkObject {
  /**
   * Immutable compiled member span, bounds and centroid.
   */
  runtime: IAutoMovieCompiledInstanceSet["chunks"][number];

  /**
   * Metre radius of the chunk's slot-origin bounds before prototype
   * enlargement.
   */
  radius: number;

  /**
   * Chunk-owned tier meshes and selection state, updated in the existing order.
   */
  prototypes: IInstancePrototypeChunkObject[];
}
