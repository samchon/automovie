import type { ICollisionTopology } from "./ICollisionTopology";
import type { IRigidTopologyCache } from "./IRigidTopologyCache";

/** Local-space rigid topology metadata keyed by `ICollisionTopology`. */
export const RIGID_TOPOLOGY_CACHES: WeakMap<
  ICollisionTopology,
  IRigidTopologyCache
> = new WeakMap();
