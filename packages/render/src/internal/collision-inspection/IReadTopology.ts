import type { ICollisionTopology } from "./ICollisionTopology";
import type { ITopologyInput } from "./ITopologyInput";

export type IReadTopology = (
  input: ITopologyInput,
) => ICollisionTopology | null;
