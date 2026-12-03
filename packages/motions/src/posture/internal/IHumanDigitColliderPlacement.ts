import type {
  IHumanColliderPlacementPlaced,
} from "./IHumanColliderPlacementPlaced";
import type {
  IHumanDigitSegmentRead as IDigitSegmentRead,
} from "./IHumanDigitSegmentRead";

export type IHumanDigitColliderPlacement =
  IHumanColliderPlacementPlaced<IDigitSegmentRead>;
