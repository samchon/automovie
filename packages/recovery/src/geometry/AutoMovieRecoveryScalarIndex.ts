import type { IAutoMovieRecoveryScalarIndex } from "../internal/contracts";

import {
  createRecoveryScalarIndex,
} from "../internal/scalar-intervals/createRecoveryScalarIndex";

/**
 * Immutable face-height interval queries for one admitted observation mesh.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryScalarIndex {
  /**
   * Indexes source triangle height intervals for cuts and slabs.
   *
   * Queries return original face IDs in ascending order. Cuts include interval
   * endpoints. Slabs intersect strictly, including flat faces inside their
   * bounds.
   *
   * @throws On missing heights, out-of-range addresses or unordered slab
   * bounds.
   */
  export function create(
    triangles: readonly (readonly [number, number, number])[],
    heights: readonly number[],
  ): IAutoMovieRecoveryScalarIndex.ICreateResult {
    return createRecoveryScalarIndex(triangles, heights);
  }
}
