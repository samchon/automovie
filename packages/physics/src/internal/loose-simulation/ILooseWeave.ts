import type { IBoxTree } from "./IBoxTree";
import type { ILooseChains } from "./ILooseChains";
import type { ILooseCross } from "./ILooseCross";

/** How cords may meet each other between two known seconds. */
export interface ILooseWeave {
  /** How their pieces hang together. */
  readonly chains: ILooseChains;

  /** Every two cords that do not pass each other freely, by the first times the count of all cords plus the second. */
  readonly crosses: ReadonlyMap<number, ILooseCross>;

  /** Reusable refittable piece AABB trees and buffers across steps while piece count is unchanged. */
  readonly treeCache?: {
    nearCount: number;
    nearBoxes: Float64Array;
    nearTree: IBoxTree | null;
    crossCount: number;
    crossBoxes: Float64Array;
    crossTree: IBoxTree | null;
  };
}
