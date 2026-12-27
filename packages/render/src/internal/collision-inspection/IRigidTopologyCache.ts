import type { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";

import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";

/**
 * Local-space topology structures computed once per `ICollisionTopology` and
 * reused across frames for rigid meshes, following FCL `BVHModel` (`ae86ecde7880`)
 * and Bullet3 `btBvhTriangleMeshShape` (`d3afe76132fc`).
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the hierarchy
 * kept with its geometry
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the hierarchy kept
 * with its geometry
 */
export interface IRigidTopologyCache {
  localSurface?: ICollisionTriangleSurface;
  localHierarchy?: IHierarchy;
  localComponents?: Uint32Array;

  /** `XYZ` of one vertex of each component. */
  localRepresentatives?: Float64Array;
  localDirectedCycle?: boolean;

  /** The triangles as physics takes them. */
  crossing?: AutoMoviePhysicsSurfaceCrossing.IShape;
}
