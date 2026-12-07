import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";
import type { IAgainst } from "./IAgainst";

export type IMeasuredPlacement = IHumanColliderPlacementPlaced<{
  place: number;
  own: readonly (IAgainst | undefined)[];
}>;
