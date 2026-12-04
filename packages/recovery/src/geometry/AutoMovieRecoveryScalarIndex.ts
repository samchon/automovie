import type { IAutoMovieRecoveryScalarIndex } from "@automovie/interface";
import {
  createRecoveryScalarIndex,
} from "../internal/scalar-intervals/createRecoveryScalarIndex";

/** Immutable face-height interval queries for one admitted observation mesh. */
export namespace AutoMovieRecoveryScalarIndex {
  /**
   * Index each source triangle's height interval. Supply finite vertex heights
   * and three in-range integer addresses per face. Queries return original face
   * IDs in ascending order. A cut includes its interval endpoints. A slab
   * requires a face maximum above its lower bound and a minimum below its upper
   * bound, so it also retains a flat face strictly inside the slab.
   *
   * @throws If no source height exists, an address leaves the height chart, or
   *   a slab is unordered.
   */
  export function create(
    triangles: readonly (readonly [number, number, number])[],
    heights: readonly number[],
  ): IAutoMovieRecoveryScalarIndex.ICreateResult {
    return createRecoveryScalarIndex(triangles, heights);
  }
}
