import type { IHumanColliderPlacementPlaced } from "../../posture/internal/IHumanColliderPlacementPlaced";
import type { IAgainst } from "./IAgainst";

export type IMeasuredPlacement = IHumanColliderPlacementPlaced<{
  place: number;
  own: readonly (IAgainst | undefined)[];
}>;
