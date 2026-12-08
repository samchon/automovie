import type { IDrawnEdges } from "./IDrawnEdges";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";

/**
 * Local-space topology structures computed once per `ICollisionTopology` and
 * reused across frames for rigid meshes, following FCL `BVHModel` (`ae86ecd`)
 * and Bullet3 `btBvhTriangleMeshShape` (`d3afe761`).
 */
export interface IRigidTopologyCache {
  localHierarchy?: ITriangleHierarchy;
  localComponents?: Uint32Array;
  localEdges?: IDrawnEdges;
  localDirectedCycle?: boolean;
}
