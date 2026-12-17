import type { ITopologyInput } from "../collision-inspection/ITopologyInput";
import type { IRigidPartRange } from "./IRigidPartRange";

/** Shared immutable source membership for every chunk over these exact buffers. */
export interface IRigidPartRanges {
  readonly input: ITopologyInput;
  readonly ranges: readonly IRigidPartRange[];
}
