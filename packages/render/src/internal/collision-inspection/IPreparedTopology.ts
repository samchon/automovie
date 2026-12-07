import type { ICollisionTopology } from "./ICollisionTopology";
import type { ITopologyInput } from "./ITopologyInput";

/**
 * A bound geometry's latest topology reading and its source revision.
 */
export interface IPreparedTopology {
  readonly input: ITopologyInput;
  readonly topology: ICollisionTopology | null;
}
