import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { createNativePhysicalGeometryQueries } from "../../internal/physical-geometry/createNativePhysicalGeometryQueries";

/** Prepares convex collision queries without a dynamics world. */
export namespace AutoMoviePhysicsPhysicalGeometry {
  /**
   * Prepare exact convex queries with no dynamics world.
   *
   * A contact keeps a null impulse, so it cannot pass for a solver result. It
   * is the least signed distance over both colliders' wire frames: exact
   * apart, the deepest wire's depth overlapping. Colliders whose bounds are
   * farther apart than the prediction on some axis are skipped. A point
   * projects to the collider's nearest surface point, from either side.
   */
  export async function prepare(): Promise<IAutoMoviePreparePhysicalGeometry.IQueries> {
    return createNativePhysicalGeometryQueries();
  }
}
