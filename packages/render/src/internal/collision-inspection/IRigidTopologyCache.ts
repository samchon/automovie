import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IDrawnEdges } from "./IDrawnEdges";
import type { IHierarchy } from "./IHierarchy";

/**
 * Local-space topology structures computed once per `ICollisionTopology` and
 * reused across frames for rigid meshes, following FCL `BVHModel` (`ae86ecde7880`)
 * and Bullet3 `btBvhTriangleMeshShape` (`d3afe76132fc`).
 */
export interface IRigidTopologyCache {
  localSurface?: ICollisionTriangleSurface;
  localHierarchy?: IHierarchy;
  localComponents?: Uint32Array;

  /** `XYZ` of one vertex of each component. */
  localRepresentatives?: Float64Array;
  localEdges?: IDrawnEdges;
  localDirectedCycle?: boolean;
}
