import type { ITopologyInput } from "./ITopologyInput";
import type { ICollisionTopology } from "./ICollisionTopology";

export type IReadTopology = (
  input: ITopologyInput,
) => ICollisionTopology | null;
