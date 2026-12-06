import type { ITopologyInput } from "./ITopologyInput";
import type { ICollisionTopology } from "./ICollisionTopology";

/**
 * A bound geometry's latest topology reading and its source revision.
 */
export interface IPreparedTopology {
  readonly input: ITopologyInput;
  readonly topology: ICollisionTopology | null;
}
